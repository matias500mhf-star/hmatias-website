import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync,readdirSync} from 'node:fs';
import catalog from '../../data/catalog.json' with {type:'json'};
import publicCatalog from '../../data/public-catalog.json' with {type:'json'};
import {validateRfq,UNITS,CATEGORY_LABELS,SECTOR_LABELS,INCOTERMS,REQUIRED_CERTIFICATIONS} from '../../rfq-model.js';
import {createSourcingRequest,getSourcingRequest,listSourcingRequests,updateSourcingRequestStatus} from '../src/sourcing.js';
import core from '../src/index.js';
import router from '../src/router.js';
import {runMaintenance} from '../src/maintenance.js';

// A real SQLite database exercises migrations, bindings, deduplication and retention.
export function testEnvironment(){
  const db=new DatabaseSync(':memory:');
  const migrations=new URL('../migrations/',import.meta.url);
  for(const file of readdirSync(migrations).filter(f=>f.endsWith('.sql')).sort())db.exec(readFileSync(new URL(file,migrations),'utf8'));
  const seedItem=db.prepare(`INSERT INTO items(
    id,name,name_pt,category,specification,unit,aliases_json,keywords_json,search_text,public_visible,management_mode
  ) VALUES(?,?,?,?,?,?,?,?,?,1,'seed')`);
  for(const item of catalog.items.filter(row=>row.id!=='item-formaldehyde')){
    const searchText=[item.name,item.name_pt,item.specification,...(item.aliases||[]),...(item.keywords||[])].filter(Boolean).join(' ').toLowerCase();
    seedItem.run(item.id,item.name,item.name_pt||item.name,item.category,item.specification||null,item.unit||null,
      JSON.stringify(item.aliases||[]),JSON.stringify(item.keywords||[]),searchText);
  }
  const adapter={prepare(sql){return {bind(...args){return {
    async run(){const result=db.prepare(sql).run(...args);return {meta:{changes:Number(result.changes)}};},
    async first(){return db.prepare(sql).get(...args)||null;},
    async all(){return {results:db.prepare(sql).all(...args)};}
  };},async all(){return {results:db.prepare(sql).all()};}};},async batch(statements){return Promise.all(statements.map(s=>s.run()));}};
  return {db,env:{SOURCE_AO_DB:adapter,PII_ENCRYPTION_KEY:'synthetic-test-encryption-key',ADMIN_API_TOKEN:'synthetic-test-admin-token',CONFIRMATION_SECRET:'synthetic-test-confirmation-secret',CONTACT_RETENTION_DAYS:'180',WEBSITE_LEADS_TURNSTILE_SECRET:'synthetic-turnstile-secret'}};
}
export function rfqFixture(){return {
  rfq_version:1,client_token:'a'.repeat(64),consent:true,website:'',turnstileToken:'synthetic-valid-turnstile-token',
  items:[{catalog_item_id:'item-ppe-workplace-safety',category:'forged-category',description:'Luvas de proteção',specification:'Tamanho L, EN 388',quantity:25,unit:'par'},{catalog_item_id:'item-vci-corrosion-protection',description:'Proteção VCI',specification:'Ficha técnica necessária',quantity:4,unit:'rolo'}],
  requester_name:'Cliente de teste',company:'Empresa de teste',tax_id:'5001578065',buyer_type:'company',requester_contact:'+244 900 000 000',contact_channel:'whatsapp',
  sector:'construction_infrastructure',incoterm:'DDP',required_certifications:['quality_mtr','three_way_matching'],
  location:'Viana, Luanda',needed_by:'',urgency:'urgent',intent:'recurring',alternatives:'discuss',budget:'100000',notes:'Pedido sintético',origin:'catalog',language:'pt'
};}
const request=(data,origin='https://comercialhmatiasps.com')=>new Request('https://api.test/api/sourcing-requests',{method:'POST',headers:{origin,'content-type':'application/json'},body:JSON.stringify(data)});
const turnstileFetch=async()=>new Response(JSON.stringify({success:true,hostname:'comercialhmatiasps.com'}),{status:200});
const admin=(url,options={})=>new Request('https://api.test'+url,{...options,headers:{authorization:'Bearer synthetic-test-admin-token','content-type':'application/json'}});

async function createSupplierVerificationFixture({available=true,quantity=25}={}) {
  const {db,env}=testEnvironment();
  const supplierId='supplier-stock-evidence-test';
  const itemId=catalog.items[0].id;
  const now=new Date().toISOString();
  db.prepare('INSERT INTO suppliers(id,name,location,last_verified_at) VALUES(?,?,?,?)')
    .run(supplierId,'Fornecedor de teste','Luanda',now);

  const created=await core.fetch(new Request('https://api.test/api/admin/verification-requests',{
    method:'POST',
    headers:{authorization:'Bearer synthetic-test-admin-token','content-type':'application/json'},
    body:JSON.stringify({
      supplier_id:supplierId,item_id:itemId,requirement_text:'Material de teste',
      specification:'Especificação sintética',quantity,unit:'un',location:'Luanda'
    })
  }),env);
  assert.equal(created.status,201);
  const requestPayload=await created.json();
  const requestId=requestPayload.verification_request.id;
  const confirmationUrl=new URL(requestPayload.verification_request.confirmation_path,'https://api.test');
  const submitted=await core.fetch(new Request(confirmationUrl,{
    method:'POST',
    headers:{'content-type':'application/json'},
    body:JSON.stringify({
      available,
      quantity_reported:available?quantity:null,
      price_reported:null,
      currency:null,
      lead_time:'2 dias',
      responded_by:'Contacto de teste',
      note:'Resposta sintética para teste automatizado'
    })
  }),env);
  assert.equal(submitted.status,200);
  return {db,env,requestId,itemId};
}

test('public RFQ preflight allows only the configured origin and JSON POST contract',async()=>{
  const env={PUBLIC_ORIGIN:'https://preview.example',SOURCE_AO_ENV:'staging',SOURCE_AO_STAGING_WEB_ORIGIN:'https://web-staging.example.workers.dev',SOURCE_AO_STAGING_ADDITIONAL_ORIGINS:'https://pr-327.hmatias-pr316-preview.pages.dev'};
  const request=new Request('https://api.example/api/sourcing-requests',{
    method:'OPTIONS',
    headers:{
      origin:'https://preview.example',
      'access-control-request-method':'POST',
      'access-control-request-headers':'content-type'
    }
  });
  const response=await router.fetch(request,env);
  assert.equal(response.status,204);
  assert.equal(response.headers.get('access-control-allow-origin'),'https://preview.example');
  assert.match(response.headers.get('access-control-allow-methods')||'',/POST/);

  const astroPreviewOrigin='https://pr-327.hmatias-pr316-preview.pages.dev';
  const astroPreview=await router.fetch(new Request('https://api.example/api/sourcing-requests',{
    method:'OPTIONS',headers:{origin:astroPreviewOrigin,'access-control-request-method':'POST','access-control-request-headers':'content-type'}
  }),env);
  assert.equal(astroPreview.status,204);
  assert.equal(astroPreview.headers.get('access-control-allow-origin'),astroPreviewOrigin);
  assert.match(response.headers.get('access-control-allow-headers')||'',/content-type/i);

  const webOrigin='https://web-staging.example.workers.dev';
  const webPreflight=await router.fetch(new Request('https://api.example/api/sourcing-requests',{
    method:'OPTIONS',headers:{origin:webOrigin,'access-control-request-method':'POST','access-control-request-headers':'content-type'}
  }),env);
  assert.equal(webPreflight.status,204);
  assert.equal(webPreflight.headers.get('access-control-allow-origin'),webOrigin);

  const foreign=await router.fetch(new Request('https://api.example/api/sourcing-requests',{
    method:'OPTIONS',
    headers:{
      origin:'https://untrusted.example',
      'access-control-request-method':'POST',
      'access-control-request-headers':'content-type'
    }
  }),env);
  assert.equal(foreign.status,403);
  assert.equal(foreign.headers.get('access-control-allow-origin'),null);

  const unsupportedHeader=await router.fetch(new Request('https://api.example/api/sourcing-requests',{
    method:'OPTIONS',
    headers:{
      origin:'https://preview.example',
      'access-control-request-method':'POST',
      'access-control-request-headers':'authorization,content-type'
    }
  }),env);
  assert.equal(unsupportedHeader.status,403);
});

test('staging additional CORS origins are disabled outside staging and reject path entries',async()=>{
  const origin='https://pr-327.hmatias-pr316-preview.pages.dev';
  const requestFor=(env)=>router.fetch(new Request('https://api.example/api/sourcing-requests',{
    method:'OPTIONS',headers:{origin,'access-control-request-method':'POST','access-control-request-headers':'content-type'}
  }),env);
  const outsideStaging=await requestFor({
    PUBLIC_ORIGIN:'https://api.example',
    SOURCE_AO_STAGING_ADDITIONAL_ORIGINS:origin
  });
  assert.equal(outsideStaging.status,403);
  assert.equal(outsideStaging.headers.get('access-control-allow-origin'),null);

  const malformed=await requestFor({
    PUBLIC_ORIGIN:'https://api.example',
    SOURCE_AO_ENV:'staging',
    SOURCE_AO_STAGING_ADDITIONAL_ORIGINS:origin+'/unexpected-path'
  });
  assert.equal(malformed.status,403);
  assert.equal(malformed.headers.get('access-control-allow-origin'),null);
});

test('RFQ validates catalog identity, strict quantities, contact, consent and dates',()=>{
  const input=rfqFixture();const result=validateRfq(input,catalog);
  assert.equal(result.ok,true);assert.equal(result.value.items[0].category,'industrial-supply');
  for(const quantity of [0,-1,Infinity,true,'NaN'])assert.equal(validateRfq({...input,items:[{...input.items[0],quantity}]},catalog).ok,false);
  assert.equal(validateRfq({...input,items:[{...input.items[0],catalog_item_id:'invented'}]},catalog).code,'invalid_catalog_item');
  assert.equal(validateRfq({...input,requester_contact:'abcde'},catalog).code,'invalid_contact');
  assert.equal(validateRfq({...input,consent:false},catalog).code,'invalid_consent');
  assert.equal(validateRfq({...input,needed_by:'2099-02-30'},catalog).code,'invalid_date');
  assert.equal(validateRfq({...input,needed_by:'2000-01-01'},catalog).code,'invalid_date');
  assert.equal(validateRfq({...input,items:Array(21).fill(input.items[0])},catalog).code,'invalid_items');
});

test('RFQ rejects incomplete item descriptions but accepts short technical references',()=>{
  const input=rfqFixture();
  const blank=validateRfq({...input,items:[{...input.items[0],description:' '}]},catalog);
  assert.equal(blank.ok,false);
  assert.equal(blank.code,'invalid_text');
  for(const description of ['g','-','/']){
    const result=validateRfq({...input,items:[{...input.items[0],description}]},catalog);
    assert.equal(result.ok,false,'description must not be a one-character or punctuation-only placeholder');
    assert.equal(result.code,'invalid_item_description');
  }
  for(const description of ['EPI','M8','Ø115']){
    const result=validateRfq({...input,items:[{...input.items[0],description}]},catalog);
    assert.equal(result.ok,true,'valid short product descriptions and technical references must remain accepted');
  }
});

test('RFQ validates NIF, company identity, sector, Incoterm and compliance requirements',()=>{
  const input=rfqFixture();
  const result=validateRfq(input,catalog);
  assert.equal(result.ok,true);
  assert.equal(result.value.tax_id,'5001578065');
  assert.equal(result.value.sector,'construction_infrastructure');
  assert.equal(result.value.incoterm,'DDP');
  assert.deepEqual(result.value.required_certifications,['quality_mtr','three_way_matching']);

  assert.equal(validateRfq({...input,tax_id:''},catalog).ok,false,'company RFQ must include a tax identifier');
  assert.equal(validateRfq({...input,company:''},catalog).ok,false,'company RFQ must include the legal entity name');
  assert.equal(validateRfq({...input,tax_id:'123'},catalog).ok,false,'tax identifier format and length must be checked');
  assert.equal(validateRfq({...input,sector:'invented-sector'},catalog).ok,false);
  assert.equal(validateRfq({...input,incoterm:'FOB'},catalog).ok,false);
  assert.equal(validateRfq({...input,required_certifications:['unknown-document']},catalog).ok,false);
  assert.equal(validateRfq({...input,required_certifications:['msds','msds']},catalog).ok,false);

  const individual={...input,buyer_type:'individual',company:'',tax_id:''};
  assert.equal(validateRfq(individual,catalog).ok,true,'individual requests must not require company NIF');
  for(const sector of Object.keys(SECTOR_LABELS)){
    assert.equal(validateRfq({...input,sector},catalog).ok,true,'sector '+sector+' must be accepted');
  }
  for(const incoterm of INCOTERMS){
    assert.equal(validateRfq({...input,incoterm},catalog).ok,true,'Incoterm '+incoterm+' must be accepted');
  }
  for(const certification of REQUIRED_CERTIFICATIONS){
    assert.equal(validateRfq({...input,required_certifications:[certification]},catalog).ok,true,'certification '+certification+' must be accepted');
  }
});

test('Smart RFQ frontend uses the independent public intake configuration endpoint',()=>{
  const client=readFileSync(new URL('../../rfq.js',import.meta.url),'utf8');
  assert.ok(client.includes("'/api/public-intake/config'"));
  assert.ok(client.includes("apiBase()+'/ready'"));
  assert.equal(client.includes("'/api/website-leads/config'"),false);
});

test('legacy SOURCE AO quick RFQ and legacy catalog RFQ expose the shared Turnstile challenge',()=>{
  const quickPage=readFileSync(new URL('../../index.html',import.meta.url),'utf8');
  const quickClient=readFileSync(new URL('../../sourcing-ui.js',import.meta.url),'utf8');
  const legacyRfq=readFileSync(new URL('../../rfq.html',import.meta.url),'utf8');
  assert.ok(quickPage.includes('id="requestForm"'));
  assert.ok(quickClient.includes("'/api/public-intake/config'"));
  assert.ok(quickClient.includes("apiBase()+'/ready'"));
  assert.ok(quickClient.includes('turnstileToken:challengeToken'));
  assert.ok(quickClient.includes('Complete the security check before sending')||quickClient.includes('Conclua a verificação de segurança'));
  assert.ok(legacyRfq.includes('id="rfqTurnstile"'));
  assert.ok(legacyRfq.includes('id="rfqSecurityStatus"'));
});

test('every customer-visible RFQ select option satisfies the shared API contract',()=>{
  const publicPage=readFileSync(new URL('../../rfq.html',import.meta.url),'utf8');
  const publicScript=readFileSync(new URL('../../rfq.js',import.meta.url),'utf8');
  assert.ok(publicPage.includes('família de fornecimento'),'RFQ must describe catalogue entries as supply families');
  assert.ok(publicPage.includes('artigo exato'),'RFQ must ask for the exact item specification');
  assert.ok(publicScript.includes('Famílias de fornecimento disponíveis'),'catalogue notice must not imply generic entries are exact products');
  assert.ok(publicScript.includes('Artigo / material / serviço'),'the required description must refer to the requested item');
  assert.ok(publicScript.includes("PUBLIC_EXCLUDED_CATALOG_ITEMS=new Set(['item-formaldehyde'])"),'formaldehyde must not be offered or inferred as a public catalogue family');
  assert.ok(publicScript.includes('!PUBLIC_EXCLUDED_CATALOG_ITEMS.has(item.id)'),'public catalogue and inference must exclude restricted families');
  assert.equal(publicCatalog.items.some(item=>item.id==='item-formaldehyde'),false,'static public fallback must exclude the restricted family');
  assert.equal(publicScript.includes("'/source-ao/data/public-catalog.json'"),true,'RFQ must default to the sanitised static public catalogue');

  const source=readFileSync(new URL('../../rfq.js',import.meta.url),'utf8');
  const review=readFileSync(new URL('../../requests.js',import.meta.url),'utf8');
  const input=rfqFixture();
  for(const label of [
    "institution:'Instituição pública / estatal'",
    "budgeting:'Consulta de orçamento para projecto / instalação'",
    "recurring:'Fornecimento recorrente'",
    "planned:'Compra programada'"
  ]){
    assert.ok(review.includes(label),'RFQ review desk label must match the shared option: '+label);
  }
  assert.ok(source.includes('Guarde a ligação privada'),'RFQ success message must use consistent Portuguese terminology');
  assert.ok(source.includes('id="rfqSector"'),'RFQ must collect the operating sector');
  assert.ok(source.includes('id="rfqIncoterm"'),'RFQ must collect the delivery Incoterm');
  assert.ok(source.includes('id="rfqTaxId"'),'RFQ must collect the corporate tax identifier');
  assert.ok(source.includes('required_certification'),'RFQ must expose optional compliance document requirements');
  const fields=[['rfqUrgency','urgency'],['rfqIntent','intent'],['rfqBuyer','buyer_type'],['rfqAlternatives','alternatives'],['rfqChannel','contact_channel']];
  for(const [selectId,payloadKey] of fields){
    const select=source.match(new RegExp('<select id="'+selectId+'"[\\s\\S]*?<\\/select>'));
    assert.ok(select,'RFQ select '+selectId+' must exist');
    const values=[...select[0].matchAll(/<option value="([^"]+)"/g)].map(match=>match[1]);
    assert.ok(values.length>0,'RFQ select '+selectId+' must expose choices');
    for(const value of values){
      const candidate={...input,[payloadKey]:value};
      if(payloadKey==='contact_channel'&&value==='email')candidate.requester_contact='buyer@example.com';
      const result=validateRfq(candidate,catalog);
      assert.equal(result.ok,true,'RFQ choice '+selectId+'='+value+' must be accepted by validateRfq');
    }
  }
  for(const category of Object.keys(CATEGORY_LABELS)){
    const candidate={...input,items:input.items.map(item=>({...item,catalog_item_id:null,category}))};
    assert.equal(validateRfq(candidate,catalog).ok,true,'RFQ category '+category+' must be accepted');
  }
  for(const category of ['diamond-tools','measurement-instruments']){
    const candidate={...input,items:input.items.map(item=>({...item,catalog_item_id:null,category}))};
    assert.equal(validateRfq(candidate,{items:[]}).ok,true,'Specialised D1 category '+category+' must be accepted');
  }
  for(const unit of UNITS){
    const candidate={...input,items:input.items.map(item=>({...item,unit}))};
    assert.equal(validateRfq(candidate,catalog).ok,true,'RFQ unit '+unit+' must be accepted');
  }
});

test('a catalog family created and published in Ops Desk is accepted by the live RFQ validator',async()=>{
  const {db,env}=testEnvironment();
  const itemId='item-live-catalog-test';
  const created=await core.fetch(new Request('https://api.test/api/admin/items',{
    method:'POST',
    headers:{authorization:'Bearer synthetic-test-admin-token','content-type':'application/json'},
    body:JSON.stringify({
      id:itemId,name:'Live catalog test item',name_pt:'Artigo de teste live',
      category:'construction',specification:'A database-managed item',unit:'un',
      aliases:['live test'],keywords:['dynamic'],public_visible:true
    })
  }),env);
  assert.equal(created.status,201);

  const input=rfqFixture();
  input.items=[{...input.items[0],catalog_item_id:itemId,category:'construction',description:'Artigo de teste live'}];
  const result=await createSourcingRequest(request(input),env,{fetchFn:turnstileFetch});
  assert.equal(result.status,201);
  const stored=db.prepare('SELECT count(*) n FROM sourcing_requests').get().n;
  assert.equal(stored,1);
  db.close();
});

test('a private catalog family cannot be selected in a public RFQ',async()=>{
  const {db,env}=testEnvironment();
  const itemId='item-private-catalog-test';
  db.prepare(`INSERT INTO items(id,name,category,search_text,public_visible,management_mode)
    VALUES(?,?,?,?,0,'managed')`).run(itemId,'Private item','construction','private item');
  const input=rfqFixture();
  input.items=[{...input.items[0],catalog_item_id:itemId,category:'construction',description:'Private item'}];
  const result=await createSourcingRequest(request(input),env,{fetchFn:turnstileFetch});
  assert.equal(result.status,400);
  assert.equal((await result.json()).error.code,'invalid_catalog_item');
  db.close();
});

test('RFQ rejects missing, invalid and wrong-host Turnstile challenges before writing to D1',async()=>{
  const {db,env}=testEnvironment();
  const input=rfqFixture();
  const missing={...input};delete missing.turnstileToken;
  const denied=await createSourcingRequest(request(missing),env,{fetchFn:turnstileFetch});
  assert.equal(denied.status,403);
  assert.equal((await denied.json()).error.code,'turnstile_verification_failed');
  const wrongHost=await createSourcingRequest(request(input),env,{fetchFn:async()=>new Response(JSON.stringify({success:true,hostname:'attacker.example'}),{status:200})});
  assert.equal(wrongHost.status,403);
  assert.equal(db.prepare('SELECT count(*) n FROM sourcing_requests').get().n,0);
  db.close();
});

test('RFQ persists once, encrypts qualification and restricts disclosure to admin',async()=>{
  const {db,env}=testEnvironment();const input=rfqFixture();
  const first=await createSourcingRequest(request(input),env,{fetchFn:turnstileFetch});assert.equal(first.status,201);
  const created=(await first.json()).request;assert.equal(created.item_count,2);
  const retry=await createSourcingRequest(request(input),env,{fetchFn:turnstileFetch});assert.equal(retry.status,200);assert.equal((await retry.json()).request.id,created.id);
  assert.equal(db.prepare('SELECT count(*) n FROM sourcing_requests').get().n,1);
  const changed=await createSourcingRequest(request({...input,notes:'Changed payload'}),env,{fetchFn:turnstileFetch});assert.equal(changed.status,409);
  const stored=db.prepare('SELECT * FROM sourcing_requests').get();
  assert.ok(!JSON.stringify(stored).includes(input.requester_name));assert.ok(!JSON.stringify(stored).includes(input.requester_contact));assert.ok(!JSON.stringify(stored).includes(input.tax_id));assert.ok(!JSON.stringify(stored).includes(input.client_token));
  const tracking=await getSourcingRequest(new Request('https://api.test'+created.status_path),env,created.id);
  const customer=(await tracking.json()).request;assert.equal(customer.items.length,2);
  for(const field of ['rfq','requester_name','company','tax_id','sector','incoterm','required_certifications','requester_contact','contact','budget','notes','internal_notes','rfq_details_encrypted','submission_key_hash'])assert.equal(Object.hasOwn(customer,field),false);
  assert.equal((await getSourcingRequest(new Request('https://api.test/x?token=wrong'),env,created.id)).status,403);
  assert.equal((await listSourcingRequests(new Request('https://api.test/api/admin/sourcing-requests'),env)).status,401);
  const internal=await listSourcingRequests(admin('/api/admin/sourcing-requests'),env);const row=(await internal.json()).results[0];
  assert.equal(row.rfq.requester_name,input.requester_name);assert.equal(row.rfq.items[1].catalog_item_id,input.items[1].catalog_item_id);assert.equal(row.rfq.budget,100000);
  assert.equal(row.rfq.tax_id,input.tax_id);assert.equal(row.rfq.sector,input.sector);assert.equal(row.rfq.incoterm,input.incoterm);assert.deepEqual(row.rfq.required_certifications,input.required_certifications);
  for(const status of ['quoted','awarded','purchased','delivered','completed']){
    const changed=await updateSourcingRequestStatus(admin('/x',{method:'POST',body:JSON.stringify({status})}),env,created.id);assert.equal(changed.status,200);
  }
  db.prepare("UPDATE sourcing_requests SET updated_at='2020-01-01'").run();
  const maintenance=await runMaintenance(env);assert.equal(maintenance.purged_requester_contacts,1);
  const purged=db.prepare('SELECT * FROM sourcing_requests').get();assert.equal(purged.rfq_details_encrypted,'PURGED');assert.equal(purged.contact_encrypted,'PURGED');
  db.close();
});

test('supplier-reported quantity remains supplier_confirmed until HMATIAS reviews physical stock evidence',async()=>{
  const {db,env,requestId,itemId}=await createSupplierVerificationFixture();
  const response=await core.fetch(new Request(`https://api.test/api/admin/verification/${requestId}/approve`,{
    method:'POST',
    headers:{authorization:'Bearer synthetic-test-admin-token','content-type':'application/json'},
    body:JSON.stringify({item_id:itemId,reviewer:'HMATIAS test reviewer'})
  }),env);
  assert.equal(response.status,200);
  const result=await response.json();
  assert.equal(result.observation.verification_status,'supplier_confirmed');
  assert.equal(result.observation.evidence_verified,false);
  const stored=db.prepare('SELECT * FROM observations WHERE verification_request_id=?').get(requestId);
  assert.equal(stored.verification_status,'supplier_confirmed');
  assert.equal(stored.source_type,'direct_supplier_confirmation');
  assert.equal(stored.evidence_reference,`verification_request:${requestId}`);
  db.close();
});

test('physical stock becomes in_stock_confirmed only with reviewer attestation and dated evidence reference',async()=>{
  const {db,env,requestId,itemId}=await createSupplierVerificationFixture();
  const evidenceDate=new Date().toISOString().slice(0,10);
  const response=await core.fetch(new Request(`https://api.test/api/admin/verification/${requestId}/approve`,{
    method:'POST',
    headers:{authorization:'Bearer synthetic-test-admin-token','content-type':'application/json'},
    body:JSON.stringify({
      item_id:itemId,reviewer:'HMATIAS test reviewer',evidence_verified:true,
      evidence_type:'dated_photo',evidence_date:evidenceDate,evidence_reference:'DOC-TEST-STOCK-001'
    })
  }),env);
  assert.equal(response.status,200);
  const result=await response.json();
  assert.equal(result.observation.verification_status,'in_stock_confirmed');
  assert.equal(result.observation.evidence_verified,true);
  const stored=db.prepare('SELECT * FROM observations WHERE verification_request_id=?').get(requestId);
  assert.equal(stored.verification_status,'in_stock_confirmed');
  assert.equal(stored.source_type,'supplier_evidence_review');
  assert.deepEqual(JSON.parse(stored.evidence_reference),{
    type:'dated_photo',date:evidenceDate,reference:'DOC-TEST-STOCK-001'
  });
  db.close();
});

test('in-stock evidence approval rejects missing references and future dates',async()=>{
  const {db,env,requestId,itemId}=await createSupplierVerificationFixture();
  const url=`https://api.test/api/admin/verification/${requestId}/approve`;
  const headers={authorization:'Bearer synthetic-test-admin-token','content-type':'application/json'};
  const missing=await core.fetch(new Request(url,{
    method:'POST',headers,
    body:JSON.stringify({item_id:itemId,evidence_verified:true,evidence_type:'dated_photo',evidence_date:new Date().toISOString().slice(0,10)})
  }),env);
  assert.equal(missing.status,400);
  assert.equal((await missing.json()).error.code,'invalid_evidence');
  const futureDate=new Date(Date.now()+86400000*3).toISOString().slice(0,10);
  const future=await core.fetch(new Request(url,{
    method:'POST',headers,
    body:JSON.stringify({item_id:itemId,evidence_verified:true,evidence_type:'dated_photo',evidence_date:futureDate,evidence_reference:'DOC-TEST-FUTURE'})
  }),env);
  assert.equal(future.status,400);
  assert.equal((await future.json()).error.code,'invalid_evidence_date');
  assert.equal(db.prepare('SELECT COUNT(*) n FROM observations').get().n,0);
  db.close();
});





test('authenticated admin API CORS preflight is restricted to the HMATIAS origin and headers',async()=>{
  const {db,env}=testEnvironment();
  env.PUBLIC_ORIGIN='https://comercialhmatiasps.com';
  const endpoint='https://api.test/api/admin/purchase-orders/po_00000000-0000-4000-8000-000000000000/status';
  const preflight=async(origin,method,headers='authorization,content-type')=>router.fetch(new Request(endpoint,{
    method:'OPTIONS',
    headers:{
      origin,
      'access-control-request-method':method,
      'access-control-request-headers':headers
    }
  }),env);

  const allowed=await preflight(env.PUBLIC_ORIGIN,'POST');
  assert.equal(allowed.status,204);
  assert.equal(allowed.headers.get('access-control-allow-origin'),env.PUBLIC_ORIGIN);
  assert.match(allowed.headers.get('access-control-allow-methods')||'',/POST/);
  assert.match(allowed.headers.get('access-control-allow-headers')||'',/authorization/);
  assert.match(allowed.headers.get('access-control-allow-headers')||'',/content-type/);

  assert.equal((await preflight('https://attacker.example','POST')).status,403);
  assert.equal((await preflight(env.PUBLIC_ORIGIN,'DELETE')).status,403);
  assert.equal((await preflight(env.PUBLIC_ORIGIN,'POST','authorization,x-admin-token')).status,403);
  db.close();
});

test('private Sourcing Desk exposes guarded PO issuance, operations and tokenised tracking',()=>{
  const deskHtml=readFileSync(new URL('../../requests.html',import.meta.url),'utf8');
  const deskScript=readFileSync(new URL('../../requests.js',import.meta.url),'utf8');
  const deskCss=readFileSync(new URL('../../requests.css',import.meta.url),'utf8');
  const trackingHtml=readFileSync(new URL('../../track.html',import.meta.url),'utf8');
  const trackingScript=readFileSync(new URL('../../track.js',import.meta.url),'utf8');

  assert.match(deskHtml,/name="robots" content="noindex,nofollow,noarchive"/);
  assert.match(deskHtml,/name="referrer" content="no-referrer"/);
  for(const selector of [
    'purchase-orders-block','purchase-orders-panel','purchase-order-create-form',
    'po-currency','po-total-amount','po-supplier-ref','po-estimated-delivery',
    'po-logistics-notes','po-tracking-link','po-tracking-url','copy-po-tracking'
  ])assert.ok(deskHtml.includes(selector),'Private Sourcing Desk must expose '+selector);

  for(const route of [
    '/api/admin/sourcing-requests/',
    '/purchase-orders',
    '/api/admin/purchase-orders/',
    '/status',
    '/compliance'
  ])assert.ok(deskScript.includes(route),'Private PO desk must connect '+route);
  assert.ok(deskScript.includes("['awarded','purchased'].includes(row.status)"),
    'PO creation must stay gated until a sourcing request is awarded or purchased');
  assert.ok(deskScript.includes('initializePurchaseOrderControls(card,row)'),
    'PO controls must be connected to each sourcing request');
  assert.doesNotMatch(deskScript,/localStorage\.setItem\(['"]adminToken/i,
    'The admin token must not be persisted in browser storage');
  assert.match(deskCss,/\.po-admin-card/);
  assert.match(deskCss,/@media\(max-width:720px\)/);

  assert.match(trackingHtml,/id="poPanel"/);
  assert.match(trackingHtml,/name="referrer" content="no-referrer"/);
  assert.ok(trackingScript.includes('/api/purchase-orders/'));
  assert.ok(trackingScript.includes('renderPurchaseOrder'));
});

test('purchase orders remain linked to sourcing requests and expose only token-protected tracking',async()=>{
  const {db,env}=testEnvironment();
  const originalFetch=globalThis.fetch;
  let registered;
  try{
    globalThis.fetch=turnstileFetch;
    registered=await router.fetch(request(rfqFixture()),env);
  }finally{
    globalThis.fetch=originalFetch;
  }
  assert.equal(registered.status,201);
  const requestId=(await registered.json()).request.id;

  const premature=await router.fetch(admin('/api/admin/sourcing-requests/'+requestId+'/purchase-orders',{
    method:'POST',body:JSON.stringify({currency:'AOA',total_amount:'125000.50'})
  }),env);
  assert.equal(premature.status,409);
  assert.equal((await premature.json()).error.code,'request_not_awarded');

  db.prepare("UPDATE sourcing_requests SET status='awarded' WHERE id=?").run(requestId);

  const forbidden=await router.fetch(new Request('https://api.test/api/admin/sourcing-requests/'+requestId+'/purchase-orders',{
    method:'POST',headers:{'content-type':'application/json'},
    body:JSON.stringify({currency:'AOA',total_amount:'125000.50'})
  }),env);
  assert.equal(forbidden.status,401);

  const invalid=await router.fetch(admin('/api/admin/sourcing-requests/'+requestId+'/purchase-orders',{
    method:'POST',body:JSON.stringify({currency:'AOA',total_amount:'125000.999'})
  }),env);
  assert.equal(invalid.status,400);

  const invalidInitialStatus=await router.fetch(admin('/api/admin/sourcing-requests/'+requestId+'/purchase-orders',{
    method:'POST',body:JSON.stringify({currency:'AOA',total_amount:'125000.50',tracking_status:'ENTREGUE'})
  }),env);
  assert.equal(invalidInitialStatus.status,400);
  assert.equal((await invalidInitialStatus.json()).error.code,'invalid_initial_status');

  const created=await router.fetch(admin('/api/admin/sourcing-requests/'+requestId+'/purchase-orders',{
    method:'POST',body:JSON.stringify({
      currency:'AOA',total_amount:'125000.50',supplier_ref:'SUP-PRIVATE-001',
      tracking_status:'PO_EMITIDA',estimated_delivery:'2026-12-28',
      logistics_notes:'Nota logística reservada à equipa.'
    })
  }),env);
  assert.equal(created.status,201);
  const po=(await created.json()).purchase_order;
  assert.match(po.po_code,/^PO-\d{4}-[A-Z0-9]{12}$/);
  assert.equal(po.total_amount,125000.5);
  assert.match(po.tracking_path,/^\/api\/purchase-orders\/po_[a-f0-9-]{36}\?token=[a-f0-9]{64}$/);
  assert.match(po.tracking_page_path,/^\/source-ao\/track\.html#po=po_[a-f0-9-]{36}&token=[a-f0-9]{64}$/);

  const poId=po.id;
  assert.equal((await router.fetch(new Request('https://api.test/api/purchase-orders/'+poId),env)).status,401);
  assert.equal((await router.fetch(new Request('https://api.test/api/purchase-orders/'+poId+'?token=wrong'),env)).status,403);
  const privatePath=new URL(po.tracking_path,'https://api.test');

  for(const trackingStatus of ['CONFIRMADA','EM_PREPARACAO','EM_TRANSITO']){
    const body=trackingStatus==='EM_TRANSITO'
      ?{tracking_status:trackingStatus,estimated_delivery:'2026-12-29',logistics_notes:'Expedição confirmada.'}
      :{tracking_status:trackingStatus};
    const transition=await router.fetch(admin('/api/admin/purchase-orders/'+poId+'/status',{
      method:'POST',body:JSON.stringify(body)
    }),env);
    assert.equal(transition.status,200,'Valid PO transition to '+trackingStatus+' must be accepted.');
  }
  const regression=await router.fetch(admin('/api/admin/purchase-orders/'+poId+'/status',{
    method:'POST',body:JSON.stringify({tracking_status:'CONFIRMADA'})
  }),env);
  assert.equal(regression.status,409);
  assert.equal((await regression.json()).error.code,'invalid_status_transition');

  const publicResponse=await router.fetch(new Request(privatePath),env);
  assert.equal(publicResponse.status,200);
  const publicPo=(await publicResponse.json()).purchase_order;
  assert.equal(publicPo.tracking_status,'EM_TRANSITO');
  for(const field of ['currency','total_amount','supplier_ref','logistics_notes','po_document_ref','delivery_note_document_ref','invoice_document_ref','certificates_document_ref','verified_by','verification_notes','access_token_hash']){
    assert.equal(Object.hasOwn(publicPo,field),false,'Public PO tracking must not disclose '+field);
  }

  const divergenceWithoutReviewer=await router.fetch(admin('/api/admin/purchase-orders/'+poId+'/compliance',{
    method:'POST',body:JSON.stringify({three_way_match_status:'DIVERGENCIA',verification_notes:'Documento por confirmar.'})
  }),env);
  assert.equal(divergenceWithoutReviewer.status,400);
  assert.equal((await divergenceWithoutReviewer.json()).error.code,'invalid_review');

  const approvalWithoutEvidence=await router.fetch(admin('/api/admin/purchase-orders/'+poId+'/compliance',{
    method:'POST',body:JSON.stringify({three_way_match_status:'APROVADO',verified_by:'Responsável de compras'})
  }),env);
  assert.equal(approvalWithoutEvidence.status,409);
  assert.equal((await approvalWithoutEvidence.json()).error.code,'three_documents_required');

  const approved=await router.fetch(admin('/api/admin/purchase-orders/'+poId+'/compliance',{
    method:'POST',body:JSON.stringify({
      po_document_ref:'DOC-PO-001',delivery_note_document_ref:'DOC-GR-001',
      invoice_document_ref:'DOC-FAT-001',certificates_document_ref:'DOC-MTR-001',
      three_way_match_status:'APROVADO',verified_by:'Responsável de compras',
      verification_notes:'Conferência documental efectuada.'
    })
  }),env);
  assert.equal(approved.status,200);

  const rollbackCompliance=await router.fetch(admin('/api/admin/purchase-orders/'+poId+'/compliance',{
    method:'POST',body:JSON.stringify({three_way_match_status:'PENDENTE'})
  }),env);
  assert.equal(rollbackCompliance.status,409);
  assert.equal((await rollbackCompliance.json()).error.code,'invalid_match_transition');

  const divergenceWithReviewer=await router.fetch(admin('/api/admin/purchase-orders/'+poId+'/compliance',{
    method:'POST',body:JSON.stringify({
      three_way_match_status:'DIVERGENCIA',
      verified_by:'Primeiro responsável de compras',
      verification_notes:'Documento por confirmar.'
    })
  }),env);
  assert.equal(divergenceWithReviewer.status,200);

  const evidenceChangeWithoutReviewer=await router.fetch(admin('/api/admin/purchase-orders/'+poId+'/compliance',{
    method:'POST',body:JSON.stringify({
      invoice_document_ref:'DOC-FAT-002',
      three_way_match_status:'APROVADO'
    })
  }),env);
  assert.equal(evidenceChangeWithoutReviewer.status,400);
  assert.equal((await evidenceChangeWithoutReviewer.json()).error.code,'invalid_review');

  const reapproved=await router.fetch(admin('/api/admin/purchase-orders/'+poId+'/compliance',{
    method:'POST',body:JSON.stringify({
      invoice_document_ref:'DOC-FAT-002',
      three_way_match_status:'APROVADO',
      verified_by:'Segundo responsável de compras'
    })
  }),env);
  assert.equal(reapproved.status,200);

  const listed=await router.fetch(admin('/api/admin/sourcing-requests/'+requestId+'/purchase-orders'),env);
  assert.equal(listed.status,200);
  const adminPo=(await listed.json()).results[0];
  assert.equal(adminPo.supplier_ref,'SUP-PRIVATE-001');
  assert.equal(adminPo.total_amount,125000.5);
  assert.equal(adminPo.three_way_match_status,'APROVADO');
  assert.equal(adminPo.invoice_document_ref,'DOC-FAT-002');
  assert.equal(adminPo.verified_by,'Segundo responsável de compras');

  const refreshed=await router.fetch(new Request(privatePath),env);
  const refreshedPo=(await refreshed.json()).purchase_order;
  assert.equal(refreshedPo.three_way_match_status,'APROVADO');
  assert.equal(Object.hasOwn(refreshedPo,'invoice_document_ref'),false);
  assert.equal(db.prepare('SELECT COUNT(*) n FROM sourcing_purchase_orders WHERE request_id=?').get(requestId).n,1);
  db.close();

  const routerSource=readFileSync(new URL('../src/router.js',import.meta.url),'utf8');
  assert.ok(
    routerSource.includes('po_[0-9a-f-]{36}') && routerSource.includes('sourcing-requests'),
    'Router must define scoped regex routes for public and admin purchase-order endpoints'
  );
  for(const handler of ['createPurchaseOrder','listPurchaseOrders','updatePurchaseOrder','updatePurchaseOrderCompliance','getPublicPurchaseOrder']){
    assert.ok(routerSource.includes(handler),'Router must connect '+handler);
  }
  const trackingPage=readFileSync(new URL('../../track.html',import.meta.url),'utf8');
  const trackingScript=readFileSync(new URL('../../track.js',import.meta.url),'utf8');
  for(const id of ['poPanel','poPublicCode','poStatusBadge','poEstimatedDelivery','poCompliance','poTimeline']){
    assert.ok(trackingPage.includes('id="'+id+'"'),'Private tracking page must render '+id);
  }
  assert.ok(trackingScript.includes('/api/purchase-orders/'),'Private tracking script must query the token-protected PO endpoint');
  assert.ok(trackingScript.includes('renderPurchaseOrder'),'Private tracking script must render the public PO status');
  assert.match(trackingPage,/name="referrer" content="no-referrer"/,'Private tracking page must not send its bearer token as a referrer');
});

test('public sourcing intake rejects a filled honeypot before Turnstile or D1',async()=>{
  const {db,env}=testEnvironment();
  const result=await createSourcingRequest(request({
    requirement_text:'Tubo PVC',requester_contact:'+244 900 000 000',location:'Luanda',
    turnstileToken:'synthetic-token',website:'https://spam.example'
  }),env,{fetchFn:turnstileFetch});
  assert.equal(result.status,400);
  assert.equal((await result.json()).error.code,'invalid_submission');
  assert.equal(db.prepare('SELECT count(*) n FROM sourcing_requests').get().n,0);
  db.close();
});

test('legacy quick sourcing intake now requires Turnstile before D1 write',async()=>{
  const {db,env}=testEnvironment();
  const input={requirement_text:'Tubo PVC',requester_contact:'+244 900 000 000',location:'Luanda'};
  const denied=await createSourcingRequest(request(input),env,{fetchFn:turnstileFetch});
  assert.equal(denied.status,403);
  assert.equal((await denied.json()).error.code,'turnstile_verification_failed');
  assert.equal(db.prepare('SELECT count(*) n FROM sourcing_requests').get().n,0);
  db.close();
});

test('legacy intake is preserved and invalid payloads receive explicit errors',async()=>{
  const {db,env}=testEnvironment();
  const old=await createSourcingRequest(request({requirement_text:'Tubo PVC',requester_contact:'+244 900 000 000',location:'Luanda',turnstileToken:'synthetic-valid-turnstile-token'}),env,{fetchFn:turnstileFetch});assert.equal(old.status,201);
  const created=(await old.json()).request;assert.equal((await getSourcingRequest(new Request('https://api.test'+created.status_path),env,created.id)).status,200);
  assert.equal((await createSourcingRequest(request(null),env)).status,400);
  assert.equal((await createSourcingRequest(request({x:'x'.repeat(40001)}),env)).status,413);
  assert.equal((await createSourcingRequest(request({...rfqFixture(),rfq_version:99}),env)).status,400);
  db.close();
});
