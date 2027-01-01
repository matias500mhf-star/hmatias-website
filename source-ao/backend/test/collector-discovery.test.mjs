import test from 'node:test';
import assert from 'node:assert/strict';
import {
  isSafeDiscoveryUrl,
  htmlToText,
  scoreDiscoveryEvidence,
  processPendingDiscoveryJobs
} from '../src/collector-discovery.js';

test('discovery URL guard blocks local and private network targets',()=>{
  for(const url of [
    'http://localhost/admin',
    'http://127.0.0.1/',
    'http://10.0.0.8/',
    'http://192.168.1.4/',
    'http://172.20.1.1/',
    'http://169.254.1.1/',
    'file:///etc/passwd'
  ]){
    assert.equal(isSafeDiscoveryUrl(url),false,url);
  }
  assert.equal(isSafeDiscoveryUrl('https://example.com/catalogo'),true);
});

test('html extraction drops executable markup and keeps supplier evidence',()=>{
  const text=htmlToText('<html><head><title>Fornecedor</title><style>.x{}</style></head><body><script>alert(1)</script><h1>Cinta PP 9mm</h1><p>Embalagem industrial em Luanda</p></body></html>');
  assert.match(text,/Cinta PP 9mm/);
  assert.match(text,/Luanda/);
  assert.doesNotMatch(text,/alert/);
});

test('discovery evidence ranking rewards query and curated capability overlap',()=>{
  const run={
    query:'cinta PP 9mm',
    query_variants_json:JSON.stringify(['PP strapping 9mm','cinta de arquear 9mm'])
  };
  const supplier={
    website:'https://example.com',
    capabilities_json:JSON.stringify(['polypropylene packaging','industrial packaging'])
  };
  const strong=scoreDiscoveryEvidence(run,supplier,'Fornecedor de PP strapping e cinta PP 9mm para embalagem industrial em Luanda.');
  const weak=scoreDiscoveryEvidence(run,supplier,'Empresa de serviços administrativos e mobiliário.');
  assert.ok(strong>weak);
  assert.ok(strong>=14);
});


test('orphan discovery jobs are failed individually instead of aborting the scheduled batch',async()=>{
  const calls=[];
  const job={
    id:'discover_orphan',
    search_run_id:'search_existing',
    supplier_id:'supplier_deleted',
    provider:'known_supplier_web',
    source_url:'https://supplier.example/',
    status:'pending'
  };
  const run={
    id:'search_existing',
    query:'cinta PP 9mm',
    query_variants_json:'[]',
    location:'Luanda'
  };
  const db={
    prepare(sql){
      return {
        bind(...args){
          return {
            async all(){
              if(sql.includes("FROM discovery_jobs WHERE status='pending'")){
                return {results:[job]};
              }
              throw new Error('Unexpected all() query in test: '+sql);
            },
            async first(){
              if(sql.includes('SELECT * FROM search_runs')) return run;
              if(sql.includes('SELECT s.id')) return null;
              if(sql.includes('SELECT count(*) total FROM search_candidates')) return {total:0};
              throw new Error('Unexpected first() query in test: '+sql);
            },
            async run(){
              calls.push({sql,args});
              return {meta:{changes:1}};
            }
          };
        }
      };
    }
  };

  const result=await processPendingDiscoveryJobs({SOURCE_AO_DB:db},{limit:4});
  assert.equal(result.processed,1);
  assert.equal(result.results[0].job_id,'discover_orphan');
  assert.equal(result.results[0].status,'failed');
  assert.equal(result.results[0].error,'discovery_context_missing');
  assert.deepEqual(result.results[0].missing_context,['supplier']);
  const failedUpdate=calls.find(call=>call.sql.includes("SET status='failed'"));
  assert.ok(failedUpdate);
  assert.equal(failedUpdate.args[0],'discovery_context_missing:supplier');
  assert.equal(failedUpdate.args[1],'discover_orphan');
});
