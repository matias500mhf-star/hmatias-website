import test from 'node:test';
import assert from 'node:assert/strict';
import {isAdmin} from '../src/index.js';
import {adminAuthDiagnostics} from '../src/sourcing.js';

const req=token=>new Request('https://example.test/api/admin/items',{headers:{authorization:`Bearer ${token}`}});

test('primary admin token remains valid in staging',()=>{
  assert.equal(isAdmin(req('primary-secret'),{
    SOURCE_AO_ENV:'staging',
    ADMIN_API_TOKEN:'primary-secret',
    PILOT_ADMIN_API_TOKEN:'pilot-secret'
  }),true);
});

test('ephemeral pilot token is accepted only in staging',()=>{
  assert.equal(isAdmin(req('pilot-secret'),{
    SOURCE_AO_ENV:'staging',
    ADMIN_API_TOKEN:'primary-secret',
    PILOT_ADMIN_API_TOKEN:'pilot-secret'
  }),true);

  assert.equal(isAdmin(req('pilot-secret'),{
    SOURCE_AO_ENV:'production',
    ADMIN_API_TOKEN:'primary-secret',
    PILOT_ADMIN_API_TOKEN:'pilot-secret'
  }),false);
});

test('unknown token is rejected',()=>{
  assert.equal(isAdmin(req('wrong-secret'),{
    SOURCE_AO_ENV:'staging',
    ADMIN_API_TOKEN:'primary-secret',
    PILOT_ADMIN_API_TOKEN:'pilot-secret'
  }),false);
});

test('staging admin auth diagnostics identify the matching credential without exposing token values',()=>{
  const diagnostic=adminAuthDiagnostics(req('pilot-secret'),{
    SOURCE_AO_ENV:'staging',
    ADMIN_API_TOKEN:'primary-secret',
    PILOT_ADMIN_API_TOKEN:'pilot-secret'
  });
  assert.deepEqual(diagnostic,{
    authorization_present:true,
    authorization_scheme:'bearer',
    source_ao_env:'staging',
    primary_token_configured:true,
    pilot_token_configured:true,
    pilot_token_enabled:true,
    primary_token_match:false,
    pilot_token_match:true,
    authorized:true
  });
  assert.equal(JSON.stringify(diagnostic).includes('pilot-secret'),false);
});

test('staging admin auth diagnostics explain a rejected token without exposing credentials',()=>{
  const diagnostic=adminAuthDiagnostics(req('wrong-secret'),{
    SOURCE_AO_ENV:'staging',
    ADMIN_API_TOKEN:'primary-secret',
    PILOT_ADMIN_API_TOKEN:'pilot-secret'
  });
  assert.equal(diagnostic.authorization_present,true);
  assert.equal(diagnostic.authorization_scheme,'bearer');
  assert.equal(diagnostic.pilot_token_enabled,true);
  assert.equal(diagnostic.pilot_token_match,false);
  assert.equal(diagnostic.authorized,false);
  assert.equal(JSON.stringify(diagnostic).includes('wrong-secret'),false);
});
