import test from 'node:test';
import assert from 'node:assert/strict';
import {createPartnerApplication,partnerApplicationCors} from '../src/partner-applications.js';
import {readFile} from 'node:fs/promises';

function request(body,origin='https://comercialhmatiasps.com'){
  return new Request('https://source.example/api/partner-applications',{
    method:'POST',
    headers:{origin,'content-type':'application/json'},
    body:JSON.stringify(body)
  });
}

test('partner application preflight also accepts official www origin',()=>{
  const response=partnerApplicationCors(new Request('https://source.example/api/partner-applications',{
    method:'OPTIONS',headers:{origin:'https://www.comercialhmatiasps.com',
      'access-control-request-method':'POST','access-control-request-headers':'content-type'}
  }),{PUBLIC_ORIGIN:'https://comercialhmatiasps.com'});
  assert.equal(response.status,204);
  assert.equal(response.headers.get('access-control-allow-origin'),'https://www.comercialhmatiasps.com');
});

test('partner application preflight allows only the configured origin and JSON POST',()=>{
  const env={PUBLIC_ORIGIN:'https://comercialhmatiasps.com',SOURCE_AO_ENV:'staging',SOURCE_AO_STAGING_WEB_ORIGIN:'https://web-staging.example.workers.dev'};
  const allowed=partnerApplicationCors(new Request('https://source.example/api/partner-applications',{
    method:'OPTIONS',headers:{
      origin:'https://comercialhmatiasps.com',
      'access-control-request-method':'POST',
      'access-control-request-headers':'content-type'
    }
  }),env);
  assert.equal(allowed.status,204);
  assert.equal(allowed.headers.get('access-control-allow-origin'),'https://comercialhmatiasps.com');
  assert.equal(allowed.headers.get('access-control-allow-methods'),'POST, OPTIONS');

  const webOrigin=partnerApplicationCors(new Request('https://source.example/api/partner-applications',{
    method:'OPTIONS',headers:{origin:'https://web-staging.example.workers.dev','access-control-request-method':'POST','access-control-request-headers':'content-type'}
  }),env);
  assert.equal(webOrigin.status,204);
  assert.equal(webOrigin.headers.get('access-control-allow-origin'),'https://web-staging.example.workers.dev');

  const attacker=partnerApplicationCors(new Request('https://source.example/api/partner-applications',{
    method:'OPTIONS',headers:{
      origin:'https://attacker.example',
      'access-control-request-method':'POST',
      'access-control-request-headers':'content-type'
    }
  }),env);
  assert.equal(attacker.status,403);

  const wrongMethod=partnerApplicationCors(new Request('https://source.example/api/partner-applications',{
    method:'OPTIONS',headers:{
      origin:'https://comercialhmatiasps.com',
      'access-control-request-method':'DELETE',
      'access-control-request-headers':'content-type'
    }
  }),env);
  assert.equal(wrongMethod.status,403);
});

test('partner application preflight allows the isolated Render experimental origin only',()=>{
  const env={
    PUBLIC_ORIGIN:'https://comercialhmatiasps.com',
    SOURCE_AO_ENV:'staging',
    SOURCE_AO_STAGING_ADDITIONAL_ORIGINS:'https://hm-experiment.hmatias-pr316-preview.pages.dev,https://hmatias-experiment-preview.onrender.com'
  };
  const allowed=partnerApplicationCors(new Request('https://source.example/api/partner-applications',{
    method:'OPTIONS',
    headers:{
      origin:'https://hmatias-experiment-preview.onrender.com',
      'access-control-request-method':'POST',
      'access-control-request-headers':'content-type'
    }
  }),env);
  assert.equal(allowed.status,204);
  assert.equal(allowed.headers.get('access-control-allow-origin'),'https://hmatias-experiment-preview.onrender.com');

  const unlisted=partnerApplicationCors(new Request('https://source.example/api/partner-applications',{
    method:'OPTIONS',
    headers:{
      origin:'https://not-allowlisted.invalid',
      'access-control-request-method':'POST',
      'access-control-request-headers':'content-type'
    }
  }),env);
  assert.equal(unlisted.status,403);
  assert.equal(unlisted.headers.get('access-control-allow-origin'),null);
});

test('partner application rejects incomplete commercial identity',async()=>{
  const env={
    PII_ENCRYPTION_KEY:'test-private-key',
    SOURCE_AO_DB:{prepare(){throw new Error('database should not be reached')}}
  };
  const res=await createPartnerApplication(request({
    company_name:'Empresa Teste',
    locality:'Luanda',
    partner_type:'supplier',
    capabilities:['supply']
  }),env);
  assert.equal(res.status,400);
  const body=await res.json();
  assert.equal(body.error.code,'registration_required');
});

test('partner application requires explicit privacy consent',async()=>{
  const res=await createPartnerApplication(request({
    company_name:'Empresa Técnica Lda',country_code:'AO',locality:'Luanda',partner_type:'service_provider',
    registration_number:'5000000000',contact_name:'Responsável Comercial',email:'comercial@example.com',
    capabilities:['facilities']
  }),{PII_ENCRYPTION_KEY:'test-private-key',SOURCE_AO_DB:{prepare(){throw new Error('database should not be reached')}}});
  assert.equal(res.status,400);
  assert.equal((await res.json()).error.code,'privacy_consent_required');
});

test('partner application does not expose private contact in response',async()=>{
  let inserted=false,insertSql='',insertArgs=[];
  const renderOrigin='https://hmatias-experiment-preview.onrender.com';
  const env={
    PUBLIC_ORIGIN:'https://comercialhmatiasps.com',
    SOURCE_AO_ENV:'staging',
    SOURCE_AO_STAGING_ADDITIONAL_ORIGINS:renderOrigin,
    PII_ENCRYPTION_KEY:'test-private-key',
    WEBSITE_LEADS_TURNSTILE_SECRET:'synthetic-turnstile-secret',
    SOURCE_AO_DB:{
      prepare(sql){
        return {
          bind(...args){
            return {
              async first(){return null},
              async run(){inserted=sql.includes('INSERT INTO partner_applications');insertSql=sql;insertArgs=args;return {success:true}}
            };
          }
        };
      }
    }
  };
  const res=await createPartnerApplication(request({
    company_name:'Empresa Técnica Lda',
    country_code:'CN',
    locality:'Shenzhen',
    partner_type:'service_provider',
    registration_number:'5000000000',
    contact_name:'Responsável Comercial',
    email:'comercial@example.com',
    whatsapp:'+244900000000',
    website:'https://example.com',
    capabilities:['facilities','plumbing'],
    sectors:['construction'],
    note:'Disponível para manutenção e pequenas obras.',
    privacy_consent:true,
    turnstileToken:'synthetic-valid-turnstile-token'
  }),renderOrigin),env,{fetchFn:async()=>new Response(JSON.stringify({success:true,hostname:'hmatias-experiment-preview.onrender.com'}),{status:200})});
  assert.equal(res.status,201);
  assert.equal(res.headers.get('access-control-allow-origin'),renderOrigin,
    'A successful Render submission must receive CORS permission on its final response.');
  assert.equal(res.headers.get('vary'),'Origin');
  const body=await res.json();
  assert.equal(body.ok,true);
  assert.match(body.reference,/^PAR-[0-9]{8}-[A-Z0-9]{6}$/);
  assert.equal(Object.hasOwn(body,'email'),false);
  assert.equal(Object.hasOwn(body,'whatsapp'),false);
  assert.equal(inserted,true);
  assert.match(insertSql,/privacy_consent_at/);
  assert.match(insertSql,/privacy_notice_version/);
  assert.equal(insertArgs.at(-1),'source-ao-partner-privacy-2026-11');
});

test('partner application rejects untrusted origins and failed Turnstile without creating a record',async()=>{
  let writes=0;
  const env={PII_ENCRYPTION_KEY:'test-private-key',WEBSITE_LEADS_TURNSTILE_SECRET:'synthetic-secret',SOURCE_AO_DB:{prepare(){return {bind(){return {async first(){return null},async run(){writes++;return {success:true}}}}}}}};
  const payload={company_name:'Empresa Técnica Lda',country_code:'AO',locality:'Luanda',partner_type:'service_provider',
    registration_number:'5000000000',contact_name:'Responsável Comercial',email:'comercial@example.com',
    capabilities:['facilities'],privacy_consent:true,turnstileToken:'synthetic-token'};
  const originDenied=await createPartnerApplication(request(payload,'https://attacker.example'),env,{fetchFn:async()=>new Response(JSON.stringify({success:true,hostname:'comercialhmatiasps.com'}),{status:200})});
  assert.equal(originDenied.status,403);
  assert.equal(originDenied.headers.get('access-control-allow-origin'),null,
    'A rejected origin must not receive a permissive CORS response.');
  const captchaDenied=await createPartnerApplication(request(payload),env,{fetchFn:async()=>new Response(JSON.stringify({success:false,hostname:'comercialhmatiasps.com'}),{status:200})});
  assert.equal(captchaDenied.status,403);
  assert.equal(writes,0);
});

test('partner intake frontend sends the explicit consent required by the API',async()=>{
  const client=await readFile(new URL('../../partner-application.js',import.meta.url),'utf8');
  const component=await readFile(new URL('../../../platform/astro-preview/src/components/SourceAoPartnerApplication.astro',import.meta.url),'utf8');
  assert.equal(client.includes('privacy_consent:consent'),true);
  assert.equal(client.includes("confirmAccuracy") && client.includes("checked===true"),true);
  assert.equal(client.includes("fetch(base+'/ready'"),true);
  assert.equal(client.includes('health?.ready!==true'),true);
  assert.equal(client.includes('if(!serviceReady)'),true);
  assert.equal(client.includes('button.disabled=!(serviceReady&&challengeToken)'),true);
  assert.equal(client.includes('turnstileToken:challengeToken'),true);
  assert.equal(client.includes("'/api/public-intake/config'"),true);
  assert.equal(client.includes("'/api/website-leads/config'"),false);
  assert.equal(component.includes('id="partnerTurnstile"'),true);
  assert.equal(component.includes('name="website_url"'),true);
  assert.equal(component.includes('name="privacy_consent" type="checkbox" value="true" required'),true);
  assert.equal(component.includes('type="submit" disabled'),true);
});

test('legacy partner application page includes captcha and a separate hidden honeypot',async()=>{
  const legacy=await readFile(new URL('../../partner-application.html',import.meta.url),'utf8');
  assert.ok(legacy.includes('id="partnerTurnstile"'));
  assert.ok(legacy.includes('id="partnerSecurityStatus"'));
  assert.ok(legacy.includes('name="website_url"'));
  assert.ok(legacy.includes('id="confirmAccuracy"'));
});

test('partner privacy migration adds nullable consent audit fields without backfilling old records',async()=>{
  const sql=await readFile(new URL('../migrations/0027_partner_application_privacy_consent.sql',import.meta.url),'utf8');
  assert.match(sql,/ALTER TABLE partner_applications ADD COLUMN privacy_consent_at TEXT/);
  assert.match(sql,/ALTER TABLE partner_applications ADD COLUMN privacy_notice_version TEXT/);
  assert.doesNotMatch(sql,/UPDATE partner_applications/i);
});
