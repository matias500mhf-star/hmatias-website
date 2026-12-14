import test from 'node:test';
import assert from 'node:assert/strict';
import {
  assertNonProductionHttpsTarget,
  assertStagingReadiness
} from '../scripts/staging-target-guards.mjs';

test('staging HTTPS endpoints are accepted',()=>{
  assert.equal(
    assertNonProductionHttpsTarget('https://source-ao-api-staging.example.workers.dev').hostname,
    'source-ao-api-staging.example.workers.dev'
  );
});

test('staging targets reject non-HTTPS URLs',()=>{
  assert.throws(
    ()=>assertNonProductionHttpsTarget('http://source-ao-api-staging.example.workers.dev'),
    /must use HTTPS/
  );
});

test('staging targets reject the institutional production host and its subdomains',()=>{
  for(const value of [
    'https://comercialhmatiasps.com',
    'https://www.comercialhmatiasps.com',
    'https://api.comercialhmatiasps.com',
    'https://admin.comercialhmatiasps.com'
  ]){
    assert.throws(
      ()=>assertNonProductionHttpsTarget(value),
      /production domain/
    );
  }
});

test('staging targets reject embedded URL credentials',()=>{
  assert.throws(
    ()=>assertNonProductionHttpsTarget('https://user:password@staging.example.invalid'),
    /must not embed credentials/
  );
});

test('readiness accepts only a healthy staging environment',()=>{
  assert.equal(assertStagingReadiness({
    ok:true,
    ready:true,
    environment:'staging'
  }),true);
});

test('readiness rejects production, unknown and unhealthy environments',()=>{
  for(const readiness of [
    {ok:true,ready:true,environment:'production'},
    {ok:true,ready:true,environment:'unknown'},
    {ok:false,ready:false,environment:'staging'},
    {ok:true,ready:false,environment:'staging'},
    {ok:true,ready:true}
  ]){
    assert.throws(
      ()=>assertStagingReadiness(readiness),
      /environment=staging/
    );
  }
});
