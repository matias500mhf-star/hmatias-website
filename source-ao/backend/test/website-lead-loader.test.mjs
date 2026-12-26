import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {setImmediate as settle} from 'node:timers/promises';

const loader=readFileSync(new URL('../../../website-lead-client.js',import.meta.url),'utf8');
const intake=readFileSync(new URL('../../../website-lead-intake.js',import.meta.url),'utf8');
const stagingPreflight=readFileSync(new URL('../../../.github/workflows/source-ao-staging-preflight.yml',import.meta.url),'utf8');
const stagingDeploy=readFileSync(new URL('../../../.github/workflows/source-ao-staging-deploy.yml',import.meta.url),'utf8');
const stagingSmoke=readFileSync(new URL('../scripts/smoke-staging.mjs',import.meta.url),'utf8');
const stagingOriginResolver=readFileSync(new URL('../scripts/resolve-staging-web-origin.mjs',import.meta.url),'utf8');
const stagingSecretSync=readFileSync(new URL('../../../.github/workflows/source-ao-staging-turnstile-secret-sync.yml',import.meta.url),'utf8');
const supplyRequest=readFileSync(new URL('../../../supply-request.js',import.meta.url),'utf8');
const supplyPt=readFileSync(new URL('../../../supply.html',import.meta.url),'utf8');
const supplyEn=readFileSync(new URL('../../../supply-en.html',import.meta.url),'utf8');



function page({observerSupported=true,legacy=false}={}){
  const scripts=[];
  let observer;
  const form={listeners:new Map(),
    addEventListener(name,fn){this.listeners.set(name,fn);},
    removeEventListener(name,fn){if(this.listeners.get(name)===fn)this.listeners.delete(name);},
    emit(name){this.listeners.get(name)?.();}
  };
  const document={
    readyState:'complete',
    documentElement:{dataset:legacy?{hmatiasLeadsEndpoint:'https://example.test/v1/leads'}:{}},
    currentScript:{src:'https://example.test/website-lead-client.js'},
    getElementById:id=>id==='contactForm'?form:null,
    createElement:()=>({dataset:{}}),
    head:{appendChild:script=>scripts.push(script)}
  };
  const window={};
  if(observerSupported)window.IntersectionObserver=class{
    constructor(callback,options){this.callback=callback;this.options=options;this.disconnected=false;observer=this;}
    observe(target){assert.equal(target,form);}
    disconnect(){this.disconnected=true;}
  };
  const context=vm.createContext({document,window,URL,location:{href:'https://example.test/'}});
  vm.runInContext(loader,context);
  return {scripts,form,observer,context};
}

test('an offscreen form does not load the secure intake during initial rendering',()=>{
  const state=page();
  assert.equal(state.scripts.length,0);
  state.observer.callback([{isIntersecting:false}]);
  assert.equal(state.scripts.length,0);
});

test('approaching the form loads its intake once, including overlapping interaction',()=>{
  const state=page();
  state.observer.callback([{isIntersecting:true}]);
  state.form.emit('focusin');
  state.observer.callback([{isIntersecting:true}]);
  assert.equal(state.scripts.length,1);
  assert.match(state.scripts[0].src,/^https:\/\/example[.]test\/website-lead-intake[.]js[?]v=/);
  assert.equal(state.observer.disconnected,true);
});

test('direct form interaction starts intake without waiting for intersection',()=>{
  const state=page();
  state.form.emit('pointerdown');
  assert.equal(state.scripts.length,1);
});

test('duplicate loaders do not install a second observer or intake script',()=>{
  const state=page();
  vm.runInContext(loader,state.context);
  state.form.emit('focusin');
  assert.equal(state.scripts.length,1);
});

test('unsupported observers preserve eager loading and configured legacy intake stays separate',()=>{
  assert.equal(page({observerSupported:false}).scripts.length,1);
  const legacy=page({legacy:true});
  assert.equal(legacy.scripts.length,0);
  assert.equal(legacy.observer,undefined);
});

test('a late intake capability response preserves an already-prepared manual request',async()=>{
  const button={textContent:'Preparar pedido',closest:()=>null,parentElement:{}};
  const form={dataset:{},querySelector:selector=>{
    if(selector.includes('[data-hmatias-send-actions]'))return {};
    if(selector==='button[type="submit"]')return button;
    return null;
  }};
  const requests=[];
  const document={readyState:'complete',documentElement:{lang:'pt-AO',dataset:{}},
    getElementById:id=>id==='contactForm'?form:null};
  vm.runInNewContext(intake,{document,window:{turnstile:{}},location:{hostname:'comercialhmatiasps.com',protocol:'https:',href:'https://comercialhmatiasps.com/'},AbortSignal,
    fetch:async url=>{
      requests.push(url);
      return url.endsWith('/ready')
        ?{ok:true,json:async()=>({ready:true,environment:'production'})}
        :{ok:true,json:async()=>({enabled:true,turnstileSiteKey:'test-site-key'})};
    }});
  await settle();
  assert.equal(button.textContent,'Preparar pedido');
  assert.equal(form.dataset.hmatiasWebsiteIntake,undefined);
  assert.equal(requests.length,2);
  assert.ok(requests[0].endsWith('/ready'));
  assert.ok(requests[1].endsWith('/config'));
});

test('legacy Supply form is wired to secure multi-item lead intake in PT and EN',()=>{
  assert.ok(loader.includes("'supplyRequestForm'"));
  assert.ok(intake.includes("id:'supplyRequestForm',kind:'supply'"));
  assert.ok(intake.includes("config.kind==='supply'"));
  assert.ok(intake.includes("'item_'+index"));
  assert.ok(intake.includes("supply:'supply_quote_request'"));
  assert.match(supplyRequest,/mailto:info@comercialhmatiasps\.com/,"Legacy Supply manual handoff must use the Supply inbox");
  assert.ok(supplyRequest.includes('name="privacy_consent"'));
  assert.ok(supplyRequest.includes("length>=10"));
  assert.ok(supplyRequest.includes("form.dataset.hmatiasWebsiteIntake === 'true'"),'secure Supply intake must own submission when enabled');
  assert.ok(supplyPt.includes('website-lead-client.js'));
  assert.ok(supplyEn.includes('website-lead-client.js'));
});

test('staging readiness requires the Turnstile secret and verifies live lead intake capability',()=>{
  const required="const required=['ADMIN_API_TOKEN','CONFIRMATION_SECRET','PII_ENCRYPTION_KEY','RATE_LIMIT_SECRET','BRAVE_SEARCH_API_KEY','WEBSITE_LEADS_TURNSTILE_SECRET'];";
  const requiredForDeploy="const required=['ADMIN_API_TOKEN','CONFIRMATION_SECRET','PII_ENCRYPTION_KEY','RATE_LIMIT_SECRET','BRAVE_SEARCH_API_KEY','WEBSITE_LEADS_TURNSTILE_SECRET','ZOHO_CLIENT_ID','ZOHO_CLIENT_SECRET','ZOHO_REFRESH_TOKEN'];";
  assert.ok(stagingPreflight.includes(required),'read-only preflight must require all six Worker secrets');
  assert.ok(stagingPreflight.includes('All six required staging API Worker secret names are present'));
  assert.ok(stagingDeploy.includes(requiredForDeploy),'staging deployment must require all nine Worker secrets');
  assert.ok(stagingDeploy.includes('All nine Worker secret names are present'));
  assert.ok(stagingSmoke.includes("SOURCE_AO_STAGING_PUBLIC_ORIGIN"));
  assert.ok(stagingSmoke.includes("base+'/api/website-leads/config'"));
  assert.ok(stagingSmoke.includes("leadConfig?.enabled!==true"));
  assert.ok(stagingSmoke.includes("leadConfig.turnstileSiteKey"));
  assert.ok(stagingSmoke.includes("base+'/api/public-intake/config'"));
  assert.ok(stagingSmoke.includes("publicIntake?.enabled!==true"));
});
  
test('staging preflight and deploy resolve the web Worker origin from the staging API when no explicit value is set',()=>{
  assert.ok(stagingPreflight.includes('node scripts/resolve-staging-web-origin.mjs'));
  assert.ok(stagingDeploy.includes('node scripts/resolve-staging-web-origin.mjs'));
  assert.ok(stagingOriginResolver.includes('source-ao-api-staging'));
  assert.ok(stagingOriginResolver.includes('source-ao-web-staging'));
  assert.ok(stagingOriginResolver.includes('assertNonProductionHttpsTarget'));
  const preflightRequired=stagingPreflight.match(/required=\(([\s\S]*?)\)/)?.[1]||'';
  const deployRequired=stagingDeploy.match(/required=\(([\s\S]*?)\)/)?.[1]||'';
  assert.ok(!preflightRequired.includes('SOURCE_AO_STAGING_WEB_ORIGIN'));
  assert.ok(!deployRequired.includes('SOURCE_AO_STAGING_WEB_ORIGIN'));
});


test('Turnstile staging secret sync is manual, isolated and verifies secure lead intake',()=>{
  assert.ok(stagingSecretSync.includes("confirm == 'SYNC-STAGING-TURNSTILE'"));
  assert.ok(stagingSecretSync.includes("environment: source-ao-staging"));
  assert.ok(stagingSecretSync.includes("WEBSITE_LEADS_TURNSTILE_SECRET: ${{ secrets.WEBSITE_LEADS_TURNSTILE_SECRET }}"));
  assert.ok(stagingSecretSync.includes("npx wrangler secret put WEBSITE_LEADS_TURNSTILE_SECRET --config wrangler.staging.runtime.jsonc"));
  assert.ok(stagingSecretSync.includes("source-ao-api-staging"));
  assert.ok(stagingSecretSync.includes("/api/website-leads/config"));
  assert.ok(!stagingSecretSync.includes("wrangler d1 migrations apply"));
  assert.ok(!stagingSecretSync.includes("wrangler deploy --config wrangler.jsonc"));
  assert.ok(!stagingSecretSync.includes("DEPLOY-PRODUCTION"));
});

test('secure intake manual email fallback routes Supply separately from general enquiries',()=>{
  assert.match(intake,/const supplyRequest=config\.kind==='supply'\|\|config\.kind==='rfq'\|\|/);
  assert.match(intake,/aquisi[cç][aã]o\|fornecimento\|supply\|procurement/);
  assert.match(intake,/const supplyInbox=contactPanel\?\.dataset\.supplyEmail\|\|'info@comercialhmatiasps\.com'/);
  assert.match(intake,/const generalInbox=contactPanel\?\.dataset\.email\|\|'geral@comercialhmatiasps\.com'/);
  assert.match(intake,/const recipient=supplyRequest\?supplyInbox:generalInbox/);
  assert.match(intake,/mailto:'\+recipient/);
});

