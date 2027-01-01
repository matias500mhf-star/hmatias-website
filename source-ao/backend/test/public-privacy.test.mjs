import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {mkdtemp,readdir,readFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import vm from 'node:vm';
import router from '../src/router.js';
import core from '../src/index.js';
import {copyPublicData,PUBLIC_DATA_FILES} from '../scripts/public-data.mjs';
import {encryptPrivateText} from '../src/sourcing.js';

const secretName='PRIVATE_SUPPLIER_SENTINEL';
const secretUrl='https://private-supplier.example';
const secretEmail='buying-channel@example.invalid';
const forbidden=new Set(['supplier','supplier_id','supplier_name','supplier_candidates','website','phone','whatsapp','email','contact','fast_path','price','price_reported','quantity_reported','capabilities','contactable_candidates']);
function assertPublic(value){
  const text=JSON.stringify(value);
  for(const sentinel of [secretName,secretUrl,secretEmail,'123456789']) assert.ok(!text.includes(sentinel),sentinel);
  function visit(node){
    if(!node||typeof node!=='object')return;
    for(const [key,child] of Object.entries(node)){assert.ok(!forbidden.has(key),`private field ${key}`);visit(child);}
  }
  visit(value);
}

function fixture(t){
  const db=new DatabaseSync(':memory:');t.after(()=>db.close());
  db.exec(`
    CREATE TABLE items(id TEXT,name TEXT,category TEXT,specification TEXT,unit TEXT,search_text TEXT,name_pt TEXT,keywords_json TEXT NOT NULL DEFAULT '[]',public_visible INTEGER NOT NULL DEFAULT 0,management_mode TEXT NOT NULL DEFAULT 'seed');
    CREATE TABLE suppliers(id TEXT,name TEXT,legal_name TEXT,location TEXT,website TEXT,public_status TEXT,last_verified_at TEXT,categories_json TEXT,capabilities_json TEXT,phone TEXT,whatsapp TEXT,email TEXT);
    CREATE TABLE observations(id TEXT,item_id TEXT,supplier_id TEXT,approved_at TEXT,verification_status TEXT,quantity_reported REAL,price_reported REAL,currency TEXT,location TEXT,verified_at TEXT,expires_at TEXT,source_type TEXT);
    CREATE TABLE service_providers(id TEXT,name TEXT,service_category TEXT,specialties_json TEXT,location TEXT,website TEXT,verification_status TEXT,last_verified_at TEXT,search_text TEXT);
    CREATE TABLE private_sourcing_suppliers(
      id TEXT PRIMARY KEY,name TEXT,country_code TEXT,market_channel TEXT,supplier_role TEXT,location TEXT,website TEXT,
      capabilities_json TEXT,brands_json TEXT,quality_status TEXT,quality_evidence_json TEXT,availability_status TEXT,
      private_contact_encrypted TEXT,contact_hint TEXT,internal_notes TEXT,last_verified_at TEXT,created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE search_candidates(id TEXT PRIMARY KEY,phone TEXT,whatsapp TEXT,email TEXT,private_contact_encrypted TEXT);
  `);
  const now=new Date().toISOString(),future=new Date(Date.now()+3600000).toISOString();
  db.prepare('INSERT INTO items(id,name,category,specification,unit,search_text,public_visible) VALUES (?,?,?,?,?,?,?)').run('item-packaging-strapping','PP strapping','industrial-supply','9 mm','roll','cinta pp 9mm',1);
  db.prepare('INSERT INTO items(id,name,category,specification,unit,search_text,public_visible) VALUES (?,?,?,?,?,?,?)').run('item-unknown','PP strapping 12 mm','industrial-supply','12 mm','roll','cinta pp 12mm',1);
  db.prepare('INSERT INTO items(id,name,category,specification,unit,search_text,public_visible) VALUES (?,?,?,?,?,?,?)').run('item-private','Disco diamantado 115 mm — rascunho','diamond-tools','115 mm','un','disco diamantado 115mm synvor',0);
  for(const id of ['private-supplier-1','private-supplier-2']) db.prepare('INSERT INTO suppliers(id,name,legal_name,location,website,public_status,last_verified_at,categories_json,capabilities_json,phone,whatsapp,email) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)').run(id,secretName,null,'Luanda',secretUrl,'source_checked',now,'["industrial-supply"]','["polypropylene packaging"]','123456789','123456789',secretEmail);
  db.prepare('INSERT INTO observations VALUES (?,?,?,?,?,?,?,?,?,?,?,?)').run('private-observation','item-packaging-strapping','private-supplier-1',now,'in_stock_confirmed',15,123456789,'AOA','Luanda',now,future,'direct_supplier_confirmation');
  for(const id of ['private-service-1','private-service-2']) db.prepare('INSERT INTO service_providers VALUES (?,?,?,?,?,?,?,?,?)').run(id,secretName,'hvac','["AVAC"]','Luanda',secretUrl,'supplier_confirmed',now,'manutencao avac');
  const env={
    SOURCE_AO_ENV:'test',ADMIN_API_TOKEN:'test-admin-token',PII_ENCRYPTION_KEY:'test-only-pii-key',
    SOURCE_AO_DB:{
      prepare(sql){
        const stmt=db.prepare(sql);
        const run=async(...args)=>stmt.run(...args);
        const all=async(...args)=>({results:stmt.all(...args)});
        const first=async(...args)=>stmt.get(...args);
        return {
          all:()=>all(),
          first:()=>first(),
          run:()=>run(),
          bind(...args){return {all:()=>all(...args),first:()=>first(...args),run:()=>run(...args)};}
        };
      },
      async batch(statements){for(const statement of statements)await statement.run();return [];}
    }
  };
  env.__testDb=db;
  return env;
}

test('current and legacy search routes conceal supplier identity and cost, preserving availability and dates',async t=>{
  const env=fixture(t);
  for(const api of [router,core]){
    const response=await api.fetch(new Request('https://source.example/api/search?q=cinta%20PP%209mm&location=Luanda'),env);
    assert.equal(response.status,200);const data=await response.json();assertPublic(data);
    assert.equal(data.results[0].status,'in_stock_confirmed');
    assert.equal(data.results[0].specification,'9 mm');
    assert.ok(data.results[0].verified_at&&data.results[0].expires_at);
  }
});

test('private catalog records never appear in public search even when every search term matches',async t=>{
  const env=fixture(t);
  const response=await router.fetch(new Request('https://source.example/api/search?q=disco%20diamantado%20115mm&location=Luanda'),env);
  assert.equal(response.status,200);
  const data=await response.json();
  assertPublic(data);
  assert.deepEqual(data.results,[]);
});

test('unconfirmed products do not disclose a supplier shortlist; service matches aggregate by category',async t=>{
  const env=fixture(t);
  const item=await router.fetch(new Request('https://source.example/api/search?q=cinta%20PP%2012mm'),env).then(r=>r.json());
  assertPublic(item);assert.equal(item.results.length,1);assert.equal(item.results[0].status,'discovered');
  const services=await router.fetch(new Request('https://source.example/api/search?q=manutencao'),env).then(r=>r.json());
  assertPublic(services);assert.equal(services.results.length,1);
  assert.equal(services.results[0].category,'hvac');assert.equal(services.results[0].status,'source_checked');
});

test('public procurement remains anonymous even with an admin header; the protected route decrypts contacts only for admins',async t=>{
  const env=fixture(t);
  const encrypted=await encryptPrivateText(JSON.stringify({email:secretEmail,phone:'123456789',whatsapp:'123456789'}),env.PII_ENCRYPTION_KEY);
  env.__testDb.prepare('INSERT INTO private_sourcing_suppliers(id,private_contact_encrypted,contact_hint) VALUES (?,?,?)')
    .run('private-supplier-1',encrypted,'private contact');const query='?q=cinta%20PP%209mm&location=Luanda&quantity=2';
  for(const headers of [{},{authorization:'Bearer '+env.ADMIN_API_TOKEN}]){
    const response=await router.fetch(new Request('https://source.example/api/procurement-mission'+query,{headers}),env);
    assert.equal(response.status,200);const data=await response.json();assertPublic(data);
    assert.equal(data.mission.product_matches[0].status,'in_stock_confirmed');
    assert.deepEqual(data.mission.exact_matches,[],'legacy browser must not receive anonymous rows where it expects a supplier');
    assert.equal(data.mission.requirement.quantity,2);assert.match(data.mission.rfq.pt,/9mm/);
  }
  for(const headers of [{},{authorization:'Bearer wrong-token'}]){
    const response=await router.fetch(new Request('https://source.example/api/admin/procurement-mission'+query,{headers}),env);
    assert.equal(response.status,401);
  }
  const response=await router.fetch(new Request('https://source.example/api/admin/procurement-mission'+query,{headers:{authorization:'Bearer '+env.ADMIN_API_TOKEN}}),env);
  assert.equal(response.status,200);const data=await response.json();
  assert.equal(data.mission.exact_matches[0].supplier.email,secretEmail);
  assert.equal(data.mission.exact_matches[0].price.amount,123456789);
  assert.equal(data.mission.supplier_candidates[0].name,secretName);
});

test('admin migration encrypts legacy contacts and clears supplier plaintext columns',async t=>{
  const env=fixture(t);
  const response=await router.fetch(new Request('https://source.example/api/admin/sourcing-suppliers/migrate-legacy-contacts',{
    method:'POST',
    headers:{authorization:'Bearer '+env.ADMIN_API_TOKEN,'content-type':'application/json'},
    body:JSON.stringify({suppliers:[{
      id:'private-supplier-3',name:'Imported supplier',location:'Luanda',
      phone:'244900000003',whatsapp:'244900000003',email:'imported@example.invalid',
      capabilities:['industrial packaging']
    }]})
  }),env);
  assert.equal(response.status,200);
  const result=await response.json();
  assert.equal(result.ok,true);
  assert.equal(result.remaining_legacy_contacts,0);
  assert.equal(result.imported_private_suppliers,3);
  const legacy=env.__testDb.prepare('SELECT phone,whatsapp,email FROM suppliers WHERE id=?').get('private-supplier-1');
  assert.equal(legacy.phone,null);
  assert.equal(legacy.whatsapp,null);
  assert.equal(legacy.email,null);
  const privateContact=await router.fetch(new Request('https://source.example/api/admin/sourcing-suppliers/private-supplier-1/contact',{
    headers:{authorization:'Bearer '+env.ADMIN_API_TOKEN}
  }),env);
  assert.equal(privateContact.status,200);
  const contact=(await privateContact.json()).supplier.contact;
  assert.equal(contact.email,secretEmail);
  assert.equal(contact.phone,'123456789');
  const publicResponse=await router.fetch(new Request('https://source.example/api/search?q=cinta%20PP%209mm'),env);
  assertPublic(await publicResponse.json());
  const unauthorized=await router.fetch(new Request('https://source.example/api/admin/sourcing-suppliers/migrate-legacy-contacts',{method:'POST'}),env);
  assert.equal(unauthorized.status,401);
});

test('public static build and offline search require only catalogue, opportunity and verification policy data',async t=>{
  assert.equal(PUBLIC_DATA_FILES.includes('catalog.json'),false,'master catalogue must stay private');
  assert.equal(PUBLIC_DATA_FILES.includes('public-catalog.json'),true,'sanitised catalogue must be present');
  const out=await mkdtemp(path.join(tmpdir(),'source-ao-public-'));t.after(()=>rm(out,{recursive:true,force:true}));
  await copyPublicData(out);
  assert.deepEqual((await readdir(out)).sort(),[...PUBLIC_DATA_FILES].sort());
  const requests=[];
  const context={window:{},console,fetch:async url=>{
    requests.push(url);assert.ok(PUBLIC_DATA_FILES.includes(url.replace('data/','')));
    return {ok:true,json:async()=>JSON.parse(await readFile(path.join(out,url.replace('data/','')),'utf8'))};
  }};
  vm.runInNewContext(await readFile(new URL('../../data-engine.js',import.meta.url),'utf8'),context);
  await context.window.SourceAOData.init();
  assert.equal(requests.length,3);
  const result=context.window.SourceAOData.search('cinta PP 9mm','Luanda');
  assert.ok(result.matches.length>0);assertPublic(result);
  assert.ok(result.matches.every(row=>row.status==='discovered'));
  assert.ok(context.window.SourceAOData.activeOpportunities().length>=0);
});
