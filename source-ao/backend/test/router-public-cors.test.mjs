import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../src/router.js';

const previewOrigin='https://pr-327.hmatias-pr316-preview.pages.dev';

function stagingEnv(){
  const db={
    prepare(sql){
      return {
        bind(){
          if(sql.includes('INSERT INTO rate_limit_windows')){
            return {async first(){return {count:1};}};
          }
          if(sql.includes('FROM opportunities WHERE status=')){
            return {async all(){return {results:[]};}};
          }
          throw new Error('Unexpected SQL in isolated CORS test: '+sql);
        }
      };
    }
  };
  return {
    SOURCE_AO_ENV:'staging',
    SOURCE_AO_DB:db,
    RATE_LIMIT_SECRET:'test-rate-limit-secret-for-public-opportunity-feed',
    PUBLIC_ORIGIN:'https://comercialhmatiasps.com',
    SOURCE_AO_STAGING_ADDITIONAL_ORIGINS:previewOrigin
  };
}

async function getOpportunities(origin){
  return worker.fetch(new Request('https://source-ao-api-staging.matias500-mhf.workers.dev/api/opportunities',{
    method:'GET',
    headers:{origin,'cf-connecting-ip':'198.51.100.21',accept:'application/json'}
  }),stagingEnv());
}

test('public opportunity feed allows the exact configured staging preview origin',async()=>{
  const response=await getOpportunities(previewOrigin);
  assert.equal(response.status,200);
  assert.equal(response.headers.get('access-control-allow-origin'),previewOrigin);
  assert.match(response.headers.get('vary')||'','Origin');
  const body=await response.json();
  assert.equal(body.ok,true);
  assert.deepEqual(body.results,[]);
});

test('public opportunity feed does not grant CORS to an unconfigured origin',async()=>{
  const response=await getOpportunities('https://attacker.example');
  assert.equal(response.status,200);
  assert.equal(response.headers.get('access-control-allow-origin'),null);
});
