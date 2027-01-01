import test from 'node:test';
import assert from 'node:assert/strict';
import {verifyPublicTurnstile} from '../src/public-intake-security.js';

const SITE_KEY='1x00000000000000000000AA';
const TEST_SECRET='1x0000000000000000000000000000000AA';
const TEST_TOKEN='XXXX.DUMMY.TOKEN.XXXX';
const makeRequest=()=>new Request('https://api.staging.example/api/sourcing-requests',{
  method:'POST',
  headers:{origin:'https://source-ao-web-staging.example.workers.dev'}
});
const siteverify=hostname=>async(url,init)=>{
  assert.equal(url,'https://challenges.cloudflare.com/turnstile/v0/siteverify');
  return new Response(JSON.stringify({success:true,hostname}),{status:200});
};

test('Staging Turnstile dummy keys accept the documented example.com Siteverify hostname only in explicit test mode',async()=>{
  const env={
    SOURCE_AO_ENV:'staging',
    SOURCE_AO_STAGING_TURNSTILE_TEST_MODE:'true',
    WEBSITE_LEADS_TURNSTILE_SITE_KEY:SITE_KEY,
    WEBSITE_LEADS_TURNSTILE_SECRET:TEST_SECRET
  };
  const fetchFn=async(url,init)=>{
    const params=new URLSearchParams(init.body);
    assert.equal(params.get('response'),TEST_TOKEN);
    assert.equal(params.get('secret'),TEST_SECRET);
    return new Response(JSON.stringify({success:true,hostname:'example.com'}),{status:200});
  };
  assert.equal(await verifyPublicTurnstile(makeRequest(),env,TEST_TOKEN,{fetchFn}),true);
});

test('Turnstile dummy hostname is rejected when test mode is not explicitly enabled',async()=>{
  const common={
    SOURCE_AO_ENV:'staging',
    WEBSITE_LEADS_TURNSTILE_SITE_KEY:SITE_KEY,
    WEBSITE_LEADS_TURNSTILE_SECRET:TEST_SECRET
  };
  assert.equal(await verifyPublicTurnstile(makeRequest(),common,TEST_TOKEN,{fetchFn:siteverify('example.com')}),false);
  assert.equal(await verifyPublicTurnstile(makeRequest(),{...common,SOURCE_AO_ENV:'production',SOURCE_AO_STAGING_TURNSTILE_TEST_MODE:'true'},TEST_TOKEN,{fetchFn:siteverify('example.com')}),false);
  assert.equal(await verifyPublicTurnstile(makeRequest(),{...common,SOURCE_AO_STAGING_TURNSTILE_TEST_MODE:'true',WEBSITE_LEADS_TURNSTILE_SITE_KEY:'real-site-key'},TEST_TOKEN,{fetchFn:siteverify('example.com')}),false);
  assert.equal(await verifyPublicTurnstile(makeRequest(),{...common,SOURCE_AO_STAGING_TURNSTILE_TEST_MODE:'true',WEBSITE_LEADS_TURNSTILE_SECRET:'real-secret'},TEST_TOKEN,{fetchFn:siteverify('example.com')}),false);
});

test('ordinary Turnstile validation still requires the requesting hostname',async()=>{
  const env={SOURCE_AO_ENV:'staging',WEBSITE_LEADS_TURNSTILE_SITE_KEY:'real-site-key',WEBSITE_LEADS_TURNSTILE_SECRET:'real-secret'};
  assert.equal(await verifyPublicTurnstile(makeRequest(),env,'real-token',{fetchFn:siteverify('source-ao-web-staging.example.workers.dev')}),true);
  assert.equal(await verifyPublicTurnstile(makeRequest(),env,'real-token',{fetchFn:siteverify('example.com')}),false);
});
