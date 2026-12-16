import test from 'node:test';
import assert from 'node:assert/strict';
import {
  assertNonProductionHttpsTarget,
  assertStagingReadiness
} from '../scripts/staging-target-guards.mjs';
import {resolveStagingWebOrigin} from '../scripts/resolve-staging-web-origin.mjs';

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

test('staging web Worker origin is derived from the isolated API Worker account hostname',()=>{
  assert.equal(
    resolveStagingWebOrigin({apiBase:'https://source-ao-api-staging.example-account.workers.dev'}),
    'https://source-ao-web-staging.example-account.workers.dev'
  );
});

test('an explicitly configured staging web Worker origin is retained after validation',()=>{
  assert.equal(
    resolveStagingWebOrigin({
      apiBase:'https://source-ao-api-staging.example-account.workers.dev',
      configuredOrigin:'https://source-ao-web-staging.example-account.workers.dev'
    }),
    'https://source-ao-web-staging.example-account.workers.dev'
  );
});

test('staging web Worker origin refuses unknown API hostnames without an explicit origin',()=>{
  assert.throws(
    ()=>resolveStagingWebOrigin({apiBase:'https://api-staging.example.org'}),
    /does not use the standard source-ao-api-staging/
  );
});

test('staging web Worker origin refuses production hosts',()=>{
  assert.throws(
    ()=>resolveStagingWebOrigin({
      apiBase:'https://source-ao-api-staging.example-account.workers.dev',
      configuredOrigin:'https://admin.comercialhmatiasps.com'
    }),
    /production domain/
  );
});

test('staging web Worker origin must differ from the API Worker origin',()=>{
  assert.throws(
    ()=>resolveStagingWebOrigin({
      apiBase:'https://source-ao-api-staging.example-account.workers.dev',
      configuredOrigin:'https://source-ao-api-staging.example-account.workers.dev'
    }),
    /must be a distinct Worker origin/
  );
});
