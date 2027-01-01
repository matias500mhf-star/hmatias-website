import test from 'node:test';
import assert from 'node:assert/strict';
import {
  validateWebsiteLead,websiteLeadCors,websiteLeadConfig,verifyWebsiteLeadChallenge,createWebsiteLead,
  listWebsiteLeads,websiteDeliveryReady,deliverWebsiteLeadAlerts,websiteLeadNotificationRecipient
} from '../src/website-leads.js';
import {rateLimitPolicy} from '../src/security.js';
import {encryptPrivateText} from '../src/sourcing.js';
import {websiteLeadDesk} from '../src/website-lead-desk.js';

const body={
  kind:'contact',nonce:'550e8400-e29b-41d4-a716-446655440000',
  consent:true,website:'',name:'Cliente Teste',company:'Firma',
  phone:'+244 900 000 000',email:'teste@example.invalid',
  service:'Construção',location:'Luanda',
  details:'Solicito uma avaliação técnica.',preferred_channel:'whatsapp'
};
const submit=(data=body,origin='https://comercialhmatiasps.com')=>
  new Request('https://worker.example/api/website-leads',{
    method:'POST',headers:{origin,'content-type':'application/json'},body:JSON.stringify(data)
  });

test('accepts only explicit consent and valid business contact fields',()=>{
  const v=validateWebsiteLead(body);
  assert.equal(v.name,'Cliente Teste');
  assert.equal(v.kind,'contact');
  assert.equal('consent' in v,false);
  assert.equal('website' in v,false);
  assert.equal(validateWebsiteLead({...body,consent:false}),null);
  assert.equal(validateWebsiteLead({...body,website:'spam bot'}),null);
  assert.equal(validateWebsiteLead({...body,phone:'',email:''}),null);
  assert.equal(validateWebsiteLead({...body,kind:'test'}),null);
  assert.equal(validateWebsiteLead({...body,email:'not-an-email'}),null);
  assert.equal(validateWebsiteLead({...body,nonce:'too short'}),null);
});
test('Clean, Supply and Smart RFQ are accepted as explicit business lead types',()=>{
  assert.equal(validateWebsiteLead({...body,kind:'clean',service:'HMATIAS Clean'})?.kind,'clean');
  assert.equal(validateWebsiteLead({...body,kind:'supply',service:'HMATIAS Supply'})?.kind,'supply');
  assert.equal(validateWebsiteLead({...body,kind:'supply',service:'HMATIAS Supply',details:'x'.repeat(2401)}),null);
  assert.equal(validateWebsiteLead({...body,kind:'rfq',service:'Supply & Procurement'})?.kind,'rfq');
  assert.equal(validateWebsiteLead({...body,kind:'unknown'}),null);
});
test('all website lead notifications route to the selected HMATIAS commercial inbox',()=>{
  const env={SOURCE_AO_ALERT_TO:'geral@comercialhmatiasps.com'};
  assert.equal(websiteLeadNotificationRecipient({
    kind:'contact',service:'Aquisição e fornecimento'
  },env),'geral@comercialhmatiasps.com');
  assert.equal(websiteLeadNotificationRecipient({
    kind:'rfq',service:'Technical procurement'
  },env),'geral@comercialhmatiasps.com');
  assert.equal(websiteLeadNotificationRecipient({
    kind:'contact',service:'Construção civil'
  },env),'geral@comercialhmatiasps.com');
});

test('campaign attribution is strictly limited to public paths and non-identifying codes',()=>{
  const value=validateWebsiteLead({...body,attribution:{
    source:'Google',medium:'CPC',campaign:'facilities_luanda_2026',
    landing_path:'/facilities.html',referrer_host:'google.com'
  }});
  assert.deepEqual(value.attribution,{
    source:'google',medium:'cpc',campaign:'facilities_luanda_2026',
    landing_path:'/facilities.html',referrer_host:'google.com'
  });
  assert.equal(validateWebsiteLead({...body,attribution:{source:'lead@example.com'}}),null);
  assert.equal(validateWebsiteLead({...body,attribution:{landing_path:'/source-ao/ops.html'}}),null);
  assert.equal(validateWebsiteLead({...body,attribution:{landing_path:'/private?token=secret'}}),null);
  assert.equal(validateWebsiteLead({...body,attribution:{referrer_host:'https://example.com/contact?id=2'}}),null);
  assert.equal(validateWebsiteLead({...body,attribution:{campaign:'a'.repeat(81)}}),null);
  assert.equal(validateWebsiteLead({...body,attribution:{campaign:'obra agosto'}}),null);
  assert.equal(validateWebsiteLead({...body,attribution:{landing_path:'/source-ao/rfq.html'}})?.attribution.landing_path,'/source-ao/rfq.html');
  assert.equal(validateWebsiteLead({...body,attribution:undefined})?.attribution.source,'');
});

test('blocks cross-origin preflights and production writes',async()=>{
  assert.equal(websiteLeadCors(new Request('https://worker.example/api/website-leads',{
    method:'OPTIONS',headers:{origin:'https://attacker.example'}
  })).status,403);
  const allowed=websiteLeadCors(new Request('https://worker.example/api/website-leads',{
    method:'OPTIONS',headers:{origin:'https://comercialhmatiasps.com'}
  }));
  assert.equal(allowed.status,204);
  assert.equal(allowed.headers.get('access-control-allow-origin'),'https://comercialhmatiasps.com');
  let res=await createWebsiteLead(submit(body,'https://attacker.example'),{});
  assert.equal(res.status,403);
  res=await createWebsiteLead(submit(),{WEBSITE_LEAD_INTAKE_ENABLED:'false'});
  assert.equal(res.status,503);
  assert.equal((await res.json()).error.code,'website_intake_disabled');
});
test('current Cloudflare Pages preview and staging web Worker origins require exact staging allowlisting',async()=>{
  const stageOrigin='https://cf-pages-branch.hmatias-pr316-preview.pages.dev';
  const webOrigin='https://source-ao-web-staging.matias500-mhf.workers.dev';
  const stageEnv={
    SOURCE_AO_ENV:'staging',
    PUBLIC_ORIGIN:'https://hmatias-pr327-validation.onrender.com',
    SOURCE_AO_STAGING_WEB_ORIGIN:webOrigin,
    SOURCE_AO_STAGING_ADDITIONAL_ORIGINS:[
      stageOrigin,
      'https://pr-327.hmatias-pr316-preview.pages.dev',
      'https://hmatias-astro-preview-git-qa-base-hmatias-astro-ebe7d7-hmatias.vercel.app'
    ].join(',')
  };
  const stageRequest=new Request('https://source-ao-api-staging.matias500-mhf.workers.dev/api/website-leads',{
    method:'OPTIONS',headers:{origin:stageOrigin}
  });
  const preflight=websiteLeadCors(stageRequest,stageEnv);
  assert.equal(preflight.status,204);
  assert.equal(preflight.headers.get('access-control-allow-origin'),stageOrigin);

  const webPreflight=websiteLeadCors(new Request('https://source-ao-api-staging.matias500-mhf.workers.dev/api/website-leads',{method:'OPTIONS',headers:{origin:webOrigin}}),stageEnv);
  assert.equal(webPreflight.status,204);

  const configRequest=new Request('https://source-ao-api-staging.matias500-mhf.workers.dev/api/website-leads/config',{
    headers:{origin:stageOrigin}
  });
  const config=await websiteLeadConfig(configRequest,{...stageEnv,WEBSITE_LEAD_INTAKE_ENABLED:'false'}).json();
  assert.equal(config.ok,true);
  assert.equal(config.enabled,false);
  assert.equal(configRequest.headers.get('origin'),stageOrigin);
  assert.equal((await websiteLeadConfig(configRequest,{...stageEnv,WEBSITE_LEAD_INTAKE_ENABLED:'false'})).headers.get('access-control-allow-origin'),stageOrigin);

  const accountSpecificStageRequest=new Request('https://source-ao-api-staging.alternate-account.workers.dev/api/website-leads/config',{
    headers:{origin:stageOrigin}
  });
  const accountSpecificConfig=await websiteLeadConfig(accountSpecificStageRequest,{...stageEnv,WEBSITE_LEAD_INTAKE_ENABLED:'false'}).json();
  assert.equal(accountSpecificConfig.ok,true,'staging Worker host must be account-subdomain agnostic');
  assert.equal(accountSpecificConfig.enabled,false);

  const wrongStageOrigin=new Request('https://source-ao-api-staging.matias500-mhf.workers.dev/api/website-leads',{
    method:'OPTIONS',headers:{origin:'https://attacker.example'}
  });
  assert.equal(websiteLeadCors(wrongStageOrigin,stageEnv).status,403);
  const unlistedPreviewRequest=new Request('https://source-ao-api-staging.matias500-mhf.workers.dev/api/website-leads/config',{
    headers:{origin:'https://unlisted-preview.hmatias-pr316-preview.pages.dev'}
  });
  assert.equal(websiteLeadConfig(unlistedPreviewRequest,stageEnv).status,403);

  const productionWorkerRequest=new Request('https://source-ao-api.matias500-mhf.workers.dev/api/website-leads',{
    method:'OPTIONS',headers:{origin:stageOrigin}
  });
  assert.equal(websiteLeadCors(productionWorkerRequest,{SOURCE_AO_ENV:'production',SOURCE_AO_STAGING_WEB_ORIGIN:webOrigin}).status,403);

  const stageChallenge=await verifyWebsiteLeadChallenge(
    new Request('https://source-ao-api-staging.matias500-mhf.workers.dev/api/website-leads',{
      method:'POST',headers:{origin:stageOrigin,'content-type':'application/json'},body:JSON.stringify(body)
    }),
    {...stageEnv,WEBSITE_LEADS_TURNSTILE_SECRET:'staging-secret'},
    {turnstileToken:'valid-stage-token'},
    {fetchFn:async()=>new Response(JSON.stringify({success:true,hostname:'cf-pages-branch.hmatias-pr316-preview.pages.dev'}),{status:200})}
  );
  assert.equal(stageChallenge,true);

  const webStageChallenge=await verifyWebsiteLeadChallenge(
    new Request('https://source-ao-api-staging.matias500-mhf.workers.dev/api/website-leads',{
      method:'POST',headers:{origin:webOrigin,'content-type':'application/json'},body:JSON.stringify(body)
    }),
    {...stageEnv,WEBSITE_LEADS_TURNSTILE_SECRET:'staging-secret'},
    {turnstileToken:'valid-web-stage-token'},
    {fetchFn:async()=>new Response(JSON.stringify({success:true,hostname:'source-ao-web-staging.matias500-mhf.workers.dev'}),{status:200})}
  );
  assert.equal(webStageChallenge,true);
});

test('public intake config never advertises registration without encryption, storage and Turnstile',async()=>{
  const {publicIntakeConfig}=await import('../src/public-intake-security.js');
  const request=new Request('https://worker.example/api/public-intake/config',{
    headers:{origin:'https://comercialhmatiasps.com'}
  });
  const base={PUBLIC_ORIGIN:'https://comercialhmatiasps.com',SOURCE_AO_DB:{},
    PII_ENCRYPTION_KEY:'synthetic-key',WEBSITE_LEADS_TURNSTILE_SECRET:'synthetic-secret',
    WEBSITE_LEADS_TURNSTILE_SITE_KEY:'0x4AAAAA-test-key'};
  for(const env of [
    {...base,SOURCE_AO_DB:null},
    {...base,PII_ENCRYPTION_KEY:''},
    {...base,WEBSITE_LEADS_TURNSTILE_SECRET:''},
    {...base,WEBSITE_LEADS_TURNSTILE_SITE_KEY:'invalid key'}
  ]){
    const data=await publicIntakeConfig(request,env).json();
    assert.equal(data.enabled,false);
    assert.equal(Object.hasOwn(data,'turnstileSiteKey'),false);
  }
});

test('public intake accepts the official www origin as well as the canonical apex',async()=>{
  const {publicIntakeConfig}=await import('../src/public-intake-security.js');
  const response=publicIntakeConfig(new Request('https://worker.example/api/public-intake/config',{
    headers:{origin:'https://www.comercialhmatiasps.com'}
  }),{
    PUBLIC_ORIGIN:'https://comercialhmatiasps.com',
    SOURCE_AO_DB:{},PII_ENCRYPTION_KEY:'synthetic-key',
    WEBSITE_LEADS_TURNSTILE_SECRET:'synthetic-secret',
    WEBSITE_LEADS_TURNSTILE_SITE_KEY:'0x4AAAAA-test-key'
  });
  assert.equal(response.status,200);
  assert.equal(response.headers.get('access-control-allow-origin'),'https://www.comercialhmatiasps.com');
  assert.equal((await response.json()).enabled,true);
});

test('public intake config is independent from website-lead feature toggle and never exposes secrets',async()=>{
  const {publicIntakeConfig}=await import('../src/public-intake-security.js');
  const request=new Request('https://worker.example/api/public-intake/config',{
    headers:{origin:'https://comercialhmatiasps.com'}
  });
  const env={
    PUBLIC_ORIGIN:'https://comercialhmatiasps.com',
    SOURCE_AO_DB:{},
    PII_ENCRYPTION_KEY:'synthetic-private-key',
    WEBSITE_LEADS_TURNSTILE_SECRET:'synthetic-turnstile-secret',
    WEBSITE_LEADS_TURNSTILE_SITE_KEY:'0x4AAAAA-test-site-key',
    WEBSITE_LEAD_INTAKE_ENABLED:'false'
  };
  const response=publicIntakeConfig(request,env);
  assert.equal(response.status,200);
  assert.equal(response.headers.get('access-control-allow-origin'),'https://comercialhmatiasps.com');
  const config=await response.json();
  assert.equal(config.ok,true);
  assert.equal(config.enabled,true);
  assert.equal(config.turnstileSiteKey,env.WEBSITE_LEADS_TURNSTILE_SITE_KEY);
  assert.equal(Object.hasOwn(config,'secret'),false);
  assert.equal(JSON.stringify(config).includes(env.WEBSITE_LEADS_TURNSTILE_SECRET),false);
  assert.equal(publicIntakeConfig(new Request('https://worker.example/api/public-intake/config',{
    headers:{origin:'https://attacker.example'}
  }),env).status,403);
  const incomplete=publicIntakeConfig(request,{...env,WEBSITE_LEADS_TURNSTILE_SECRET:''});
  const disabled=await incomplete.json();
  assert.equal(disabled.enabled,false);
  assert.equal(Object.hasOwn(disabled,'turnstileSiteKey'),false);
});

test('shared Turnstile intake security rejects missing tokens and mismatched hostnames',async()=>{
  const {verifyPublicTurnstile,publicIntakeOriginAllowed}=await import('../src/public-intake-security.js');
  const request=new Request('https://api.test/api/sourcing-requests',{
    method:'POST',headers:{origin:'https://comercialhmatiasps.com','content-type':'application/json'},body:'{}'
  });
  const env={WEBSITE_LEADS_TURNSTILE_SECRET:'synthetic-secret'};
  assert.equal(publicIntakeOriginAllowed(request,{}),true);
  assert.equal(await verifyPublicTurnstile(request,env,'',{fetchFn:async()=>{throw new Error('must not fetch')}}),false);
  assert.equal(await verifyPublicTurnstile(request,env,'valid-token',{
    fetchFn:async(url,init)=>{
      assert.equal(url,'https://challenges.cloudflare.com/turnstile/v0/siteverify');
      assert.match(String(init.body),/secret=synthetic-secret/);
      return new Response(JSON.stringify({success:true,hostname:'attacker.example'}),{status:200});
    }
  }),false);
  assert.equal(await verifyPublicTurnstile(request,env,'valid-token',{
    fetchFn:async()=>new Response(JSON.stringify({success:true,hostname:'comercialhmatiasps.com'}),{status:200})
  }),true);
  const stageOrigin='https://pr-327.hmatias-pr316-preview.pages.dev';
  const webOrigin='https://source-ao-web-staging.matias500-mhf.workers.dev';
  const staging=new Request('https://api.test/api/sourcing-requests',{
    method:'POST',headers:{origin:stageOrigin},body:'{}'
  });
  const stagingEnv={SOURCE_AO_ENV:'staging',PUBLIC_ORIGIN:stageOrigin,SOURCE_AO_STAGING_WEB_ORIGIN:webOrigin};
  assert.equal(publicIntakeOriginAllowed(staging,stagingEnv),true);
  const webStaging=new Request('https://api.test/api/sourcing-requests',{
    method:'POST',headers:{origin:webOrigin},body:'{}'
  });
  assert.equal(publicIntakeOriginAllowed(webStaging,stagingEnv),true);
});

test('route has stricter creation rate limit than public searches',()=>{
  const p=rateLimitPolicy(submit(),'/api/website-leads');
  assert.equal(p.bucket,'website-lead-create');
  assert.equal(p.limit,4);
});
test('admin listing rejects missing or incorrect tokens',async()=>{
  const request=new Request('https://worker.example/api/admin/website-leads',{headers:{origin:'https://comercialhmatiasps.com'}});
  const r=await listWebsiteLeads(request,{ADMIN_API_TOKEN:'correct'});
  assert.equal(r.status,401);
});
test('delivery cannot claim acceptance without configured Zoho Mail credentials',async()=>{
  assert.equal(websiteDeliveryReady({SOURCE_AO_DB:{}}),false);
  assert.deepEqual(await deliverWebsiteLeadAlerts({SOURCE_AO_DB:{}}),{
    configured:false,processed:0,accepted:0,failed:0
  });
});
test('preserves idempotent submissions and stores only ciphertext',async()=>{
  const data=new Map();
  let inserted=0;
  const db={
    prepare(sql){
      let args=[];
      return {
        bind(...values){args=values;return this;},
        async first(){
          if(sql.startsWith('SELECT reference,payload_hash'))return data.get(args[0])||null;
          return null;
        },
        async run(){
          if(sql.includes('INSERT INTO website_leads')){
            inserted++;
            if(!data.has(args[2]))data.set(args[2],{
              reference:args[1],payload_hash:args[3],encrypted_payload:args[6]
            });
          }
          return {success:true};
        }
      };
    }
  };
  const env={WEBSITE_LEAD_INTAKE_ENABLED:'true',PII_ENCRYPTION_KEY:'safe-test-key-not-live',SOURCE_AO_DB:db,
    WEBSITE_LEADS_TURNSTILE_SECRET:'test-turnstile-secret',WEBSITE_LEADS_TURNSTILE_SITE_KEY:'0x4AAAA_testsitekey'};
  const fetchFn=async()=>new Response(JSON.stringify({success:true,hostname:'comercialhmatiasps.com'}),{status:200});
  const first=await createWebsiteLead(submit({...body,turnstileToken:'valid-challenge-token'}),env,{fetchFn});
  assert.equal(first.status,201);
  const x=await first.json();
  assert.match(x.reference,/^HM-[0-9]{8}-[A-Z0-9]{8}$/);
  assert.equal(x.saved,true);
  assert.equal(x.notification,'not_confirmed');
  const second=await createWebsiteLead(submit({...body,turnstileToken:'valid-challenge-token'}),env,{fetchFn});
  assert.equal(second.status,200);
  assert.equal((await second.json()).reference,x.reference);
  assert.equal(inserted,1);
  const saved=[...data.values()][0];
  assert.equal(saved.encrypted_payload.includes('Cliente Teste'),false);
  const conflict=await createWebsiteLead(submit({...body,details:'Texto diferente no mesmo nonce.',turnstileToken:'valid-challenge-token'}),env,{fetchFn});
  assert.equal(conflict.status,409);
});



test('sends a stored website lead notification through Zoho Mail and marks it accepted only after provider success',async()=>{
  const key='test-only-website-lead-encryption-key';
  const details={
    name:'Cliente Teste',company:'Empresa Teste',phone:'+244900000000',
    email:'teste@example.invalid',location:'Viana, Luanda',
    details:'Pedido de avaliação técnica.',preferred:'',
    attribution:{source:'',medium:'',campaign:'',landing_path:'/',referrer_host:''}
  };
  const row={
    id:'wl_550e8400-e29b-41d4-a716-446655440000',
    reference:'HM-20261212-AB12CD34',kind:'contact',service:'Construção civil',
    encrypted_payload:await encryptPrivateText(JSON.stringify(details),key),alert_attempts:0
  };
  const state={alertState:'pending',attempts:0,acceptedAt:null};
  const db={prepare(sql){
    let args=[];
    return {
      bind(...values){args=values;return this;},
      async all(){
        if(sql.includes("FROM website_leads WHERE alert_state='pending'"))
          return {results:state.alertState==='pending'?[row]:[]};
        return {results:[]};
      },
      async run(){
        if(sql.includes("SET alert_state='accepted'")){
          state.alertState='accepted';state.acceptedAt=args[0];
        }else if(sql.includes("SET alert_attempts=?")){
          state.attempts=args[0];state.nextAttempt=args[1];
        }
        return {success:true,meta:{changes:1}};
      }
    };
  }};
  const env={
    SOURCE_AO_DB:db,PII_ENCRYPTION_KEY:key,
    ZOHO_CLIENT_ID:'test-client-id',ZOHO_CLIENT_SECRET:'test-client-secret',
    ZOHO_REFRESH_TOKEN:'test-refresh-token',ZOHO_ACCOUNT_ID:'123456789',
    ZOHO_ACCOUNTS_BASE_URL:'https://accounts.zoho.com',
    ZOHO_MAIL_API_BASE_URL:'https://mail.zoho.com',
    SOURCE_AO_ALERT_FROM:'geral@comercialhmatiasps.com',
    SOURCE_AO_ALERT_TO:'geral@comercialhmatiasps.com'
  };
  const sent=[];
  const fetchFn=async(url,init)=>{
    sent.push({url:String(url),init,body:init.body?JSON.parse(init.body):null});
    const requestUrl=new URL(String(url));
    if(requestUrl.origin==='https://accounts.zoho.com'&&requestUrl.pathname==='/oauth/v2/token')
      return new Response(JSON.stringify({access_token:'test-access-token',expires_in:3600}),{status:200});
    return new Response(JSON.stringify({status:{code:200,description:'success'},data:{messageId:'zoho-test-message'}}),{status:200});
  };
  const now=new Date('2026-12-12T10:00:00.000Z');
  const result=await deliverWebsiteLeadAlerts(env,{limit:1,now,fetchFn});
  assert.deepEqual(result,{configured:true,processed:1,accepted:1,failed:0});
  assert.equal(sent.length,2);
  const tokenUrl=new URL(sent[0].url);
  assert.equal(tokenUrl.origin,'https://accounts.zoho.com');
  assert.equal(tokenUrl.pathname,'/oauth/v2/token');
  assert.equal(tokenUrl.searchParams.get('grant_type'),'refresh_token');
  assert.equal(tokenUrl.searchParams.get('client_id'),'test-client-id');
  assert.equal(tokenUrl.searchParams.get('client_secret'),'test-client-secret');
  assert.equal(tokenUrl.searchParams.get('refresh_token'),'test-refresh-token');
  assert.equal(sent[1].url,'https://mail.zoho.com/api/accounts/123456789/messages');
  assert.equal(sent[1].init.headers.authorization,'Zoho-oauthtoken test-access-token');
  assert.equal(sent[1].body.toAddress,'geral@comercialhmatiasps.com');
  assert.equal(sent[1].body.fromAddress,'geral@comercialhmatiasps.com');
  assert.match(sent[1].body.subject,/HM-20261212-AB12CD34/);
  assert.match(sent[1].body.content,/Cliente Teste/);
  assert.match(sent[1].body.content,/Pedido de avaliação técnica/);
  assert.equal(state.alertState,'accepted');
  assert.equal(state.acceptedAt,now.toISOString());
});

test('Zoho OAuth and Mail API must use a matching approved data centre',()=>{
  const base={SOURCE_AO_DB:{},PII_ENCRYPTION_KEY:'key',ZOHO_CLIENT_ID:'id',
    ZOHO_CLIENT_SECRET:'secret',ZOHO_REFRESH_TOKEN:'refresh',ZOHO_ACCOUNT_ID:'123',
    SOURCE_AO_ALERT_FROM:'geral@comercialhmatiasps.com',SOURCE_AO_ALERT_TO:'geral@comercialhmatiasps.com'};
  assert.equal(websiteDeliveryReady({...base,ZOHO_ACCOUNTS_BASE_URL:'https://accounts.zoho.eu',ZOHO_MAIL_API_BASE_URL:'https://mail.zoho.eu'}),true);
  assert.equal(websiteDeliveryReady({...base,ZOHO_ACCOUNTS_BASE_URL:'https://accounts.zoho.eu',ZOHO_MAIL_API_BASE_URL:'https://mail.zoho.com'}),false);
  assert.equal(websiteDeliveryReady({...base,ZOHO_ACCOUNTS_BASE_URL:'https://attacker.example',ZOHO_MAIL_API_BASE_URL:'https://attacker.example'}),false);
});

test('internal review shell exposes no private data or credentials',async()=>{
  const response=websiteLeadDesk();
  assert.equal(response.status,200);
  assert.equal(response.headers.get('cache-control'),'no-store, private');
  assert.equal(response.headers.get('x-robots-tag'),'noindex, nofollow, noarchive');
  assert.match(response.headers.get('content-security-policy'),/frame-ancestors 'none'/);
  const html=await response.text();
  assert.match(html,/\/api\/admin\/website-leads/);
  assert.equal(html.includes('ADMIN_API_TOKEN'),false);
  assert.equal(html.includes('geral@comercialhmatiasps.com'),false);
});

test('public site key is offered only with complete anti-bot configuration',()=>{
  const request=new Request('https://worker.example/api/website-leads/config',{
    headers:{origin:'https://comercialhmatiasps.com'}
  });
  const env={WEBSITE_LEAD_INTAKE_ENABLED:'true',SOURCE_AO_DB:{},PII_ENCRYPTION_KEY:'secret'};
  let r=websiteLeadConfig(request,env);
  assert.equal(r.status,200);
  return r.json().then(async value=>{
    assert.equal(value.enabled,false);
    assert.equal(Object.hasOwn(value,'turnstileSiteKey'),false);
    const complete={...env,WEBSITE_LEADS_TURNSTILE_SITE_KEY:'0x4AAAA_testsitekey',
      WEBSITE_LEADS_TURNSTILE_SECRET:'private-server-key'};
    r=websiteLeadConfig(request,complete);
    const config=await r.json();
    assert.equal(config.enabled,true);
    assert.equal(config.turnstileSiteKey,'0x4AAAA_testsitekey');
    assert.equal(JSON.stringify(config).includes('private-server-key'),false);
  });
});
test('server anti-bot validation rejects missing, failed and foreign-host challenges',async()=>{
  const env={WEBSITE_LEADS_TURNSTILE_SECRET:'server-secret'};
  assert.equal(await verifyWebsiteLeadChallenge(submit(body),env,{}),false);
  assert.equal(await verifyWebsiteLeadChallenge(submit(body),env,{turnstileToken:'some-token'},{
    fetchFn:async()=>new Response(JSON.stringify({success:false,hostname:'comercialhmatiasps.com'}))
  }),false);
  assert.equal(await verifyWebsiteLeadChallenge(submit(body),env,{turnstileToken:'some-token'},{
    fetchFn:async()=>new Response(JSON.stringify({success:true,hostname:'fraudulent.example'}))
  }),false);
  assert.equal(await verifyWebsiteLeadChallenge(submit(body),env,{turnstileToken:'some-token'},{
    fetchFn:async()=>new Response(JSON.stringify({success:true,hostname:'comercialhmatiasps.com'}))
  }),true);
});
test('new lead cannot be stored before the server validates Turnstile',async()=>{
  let writes=0;
  const db={prepare(sql){return{
    bind(){return this;},
    async first(){return null;},
    async run(){writes++;return{success:true};}
  };}};
  const env={WEBSITE_LEAD_INTAKE_ENABLED:'true',PII_ENCRYPTION_KEY:'test-key',SOURCE_AO_DB:db,
    WEBSITE_LEADS_TURNSTILE_SECRET:'server-key',WEBSITE_LEADS_TURNSTILE_SITE_KEY:'0x4AAAA_testsitekey'};
  const r=await createWebsiteLead(submit({...body,turnstileToken:'bad-token'}),env,{
    fetchFn:async()=>new Response(JSON.stringify({success:false,hostname:'comercialhmatiasps.com'}))
  });
  assert.equal(r.status,403);
  assert.equal((await r.json()).error.code,'turnstile_verification_failed');
  assert.equal(writes,0);
});
