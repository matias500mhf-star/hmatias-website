import test from 'node:test';
import assert from 'node:assert/strict';
import {shouldBlockStagingPath} from '../src/staging-web-worker.js';

test('staging Worker allows only the explicit public data files',()=>{
  for(const path of [
    '/data/public-catalog.json',
    '/data/opportunities.json',
    '/data/source-registry.json'
  ]){
    assert.equal(shouldBlockStagingPath(path),false,path);
  }
  for(const path of [
    '/data/catalog.json',
    '/data/suppliers.json',
    '/data/services.json',
    '/data/observations.json',
    '/data/verification-queue.json',
    '/data/acceptance-cases.json',
    '/data/'
  ]){
    assert.equal(shouldBlockStagingPath(path),true,path);
  }
});

test('staging Worker blocks private backend, docs and operational desks',()=>{
  for(const path of [
    '/backend/package.json',
    '/docs/SECURITY_AND_TRUST.md',
    '/verification-desk.html',
    '/review-desk.html',
    '/sourcing-desk.html'
  ]){
    assert.equal(shouldBlockStagingPath(path),true,path);
  }
});

test('staging Worker normalizes case and encoded separators before checking',()=>{
  assert.equal(shouldBlockStagingPath('/DATA/SUPPLIERS.JSON'),true);
  assert.equal(shouldBlockStagingPath('/data%2Fsuppliers.json'),true);
  assert.equal(shouldBlockStagingPath('/data/%2e%2e/backend/secrets.json'),true);
  assert.equal(shouldBlockStagingPath('/DATA/PUBLIC-CATALOG.JSON'),false);
});
