import test from 'node:test';
import assert from 'node:assert/strict';
import {readinessDiagnostics} from '../src/health.js';

const validEnv=()=>({
  SOURCE_AO_DB:{
    prepare(sql){
      return {
        first:async()=>sql.includes('sqlite_master')?{name:'rate_limit_windows'}:{ok:1},
        all:async()=>({results:[]})
      };
    }
  },
  ADMIN_API_TOKEN:'a'.repeat(32),
  CONFIRMATION_SECRET:'b'.repeat(32),
  PII_ENCRYPTION_KEY:'c'.repeat(32),
  RATE_LIMIT_SECRET:'d'.repeat(32),
  PUBLIC_ORIGIN:'https://comercialhmatiasps.com',
  CONTACT_RETENTION_DAYS:'180'
});

test('readiness diagnostics return missing key names but never secret values',async()=>{
  const diagnostics=await readinessDiagnostics({});
  assert.equal(diagnostics.ready,false);
  assert.ok(diagnostics.missing_configuration.includes('ADMIN_API_TOKEN'));
  assert.ok(diagnostics.missing_configuration.includes('SOURCE_AO_DB'));
  assert.equal(JSON.stringify(diagnostics).includes('aaaaaaaa'),false);
});

test('readiness diagnostics prove database and required table checks when dependencies exist',async()=>{
  const diagnostics=await readinessDiagnostics(validEnv());
  assert.equal(diagnostics.ready,true);
  assert.deepEqual(diagnostics.missing_configuration,[]);
  assert.deepEqual(diagnostics.checks,{
    configuration:true,
    database:true,
    rate_limits:true,
    contact_retention:true
  });
});

test('readiness diagnostics distinguish a missing rate limit table',async()=>{
  const env=validEnv();
  env.SOURCE_AO_DB.prepare=(sql)=>({
    first:async()=>sql.includes('sqlite_master')?null:{ok:1},
    all:async()=>({results:[]})
  });
  const diagnostics=await readinessDiagnostics(env);
  assert.equal(diagnostics.ready,false);
  assert.equal(diagnostics.checks.database,true);
  assert.equal(diagnostics.checks.rate_limits,false);
  assert.equal(diagnostics.checks.contact_retention,true);
});

test('readiness diagnostics fail closed when the retention column is absent',async()=>{
  const env=validEnv();
  env.SOURCE_AO_DB.prepare=(sql)=>({
    first:async()=>sql.includes('sqlite_master')?{name:'rate_limit_windows'}:{ok:1},
    all:async()=>{throw new Error('missing_column')}
  });
  const diagnostics=await readinessDiagnostics(env);
  assert.equal(diagnostics.ready,false);
  assert.equal(diagnostics.checks.database,true);
  assert.equal(diagnostics.checks.rate_limits,true);
  assert.equal(diagnostics.checks.contact_retention,false);
});
