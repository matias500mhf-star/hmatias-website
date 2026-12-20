import {assertNonProductionHttpsTarget,assertStagingReadiness} from './staging-target-guards.mjs';

const base=(process.env.SOURCE_AO_API_BASE||'').replace(/\/$/,'');
const token=process.env.ADMIN_API_TOKEN||'';
if(!base||!token){
  console.error('Required: SOURCE_AO_API_BASE, ADMIN_API_TOKEN');
  process.exit(2);
}
assertNonProductionHttpsTarget(base,'SOURCE_AO_API_BASE');

const headers={
  accept:'application/json',
  'content-type':'application/json',
  authorization:`Bearer ${token}`
};

async function request(path,{method='GET',body}={}){
  let response;
  try{
    response=await fetch(base+path,{
      method,
      headers,
      body:body===undefined?undefined:JSON.stringify(body),
      redirect:'error',
      signal:AbortSignal.timeout(20000)
    });
  }catch(error){
    throw new Error(`${method} ${path}: network request failed (${error instanceof Error?error.name:'unknown'})`);
  }
  const payload=await response.json().catch(()=>null);
  if(!response.ok){
    throw new Error(`${method} ${path}: HTTP ${response.status} (${payload?.error?.code||'invalid_or_unavailable_response'})`);
  }
  if(!payload||typeof payload!=='object'){
    throw new Error(`${method} ${path}: response was not a JSON object`);
  }
  return payload;
}

console.log('BRAVE 1/4 — confirm staging API identity');
const ready=await request('/ready');
assertStagingReadiness(ready);

console.log('BRAVE 2/4 — execute one AO Brave Search request');
const query='fornecedor de materiais industriais embalagem cinta PP 9mm Angola';
const discovery=await request('/api/admin/supplier-discovery',{
  method:'POST',
  body:{query,markets:['AO']}
});
if(discovery.ok!==true||discovery.engine!=='source-ao-external-discovery-pilot-v1'){
  throw new Error('Brave discovery did not return the expected pilot engine');
}
if(discovery.search_status!=='completed'||(discovery.failed_markets||[]).includes('AO')){
  throw new Error('Brave AO search did not complete successfully; check the Worker secret, provider subscription and quota');
}
if(!/^search_[0-9a-f-]{36}$/i.test(String(discovery.search_run_id||''))){
  throw new Error('Brave discovery did not return a valid persisted search-run reference');
}
const returned=Array.isArray(discovery.candidates)?discovery.candidates:[];
const reported=Number(discovery.persisted_candidates);
if(!Number.isInteger(reported)||reported<1||returned.length!==reported){
  throw new Error('Brave returned no usable supplier-source candidates or its persistence count did not match');
}
for(const item of returned){
  let source;
  try{source=new URL(String(item.source_url||''));}
  catch{throw new Error('Brave returned a candidate without a valid source URL');}
  if(source.protocol!=='https:'||source.username||source.password){
    throw new Error('Brave returned a non-HTTPS or credential-bearing source URL');
  }
  if(item.market_searched!=='AO'||item.evidence_status!=='web_candidate_only'){
    throw new Error('Brave candidate is missing its AO search attribution or unverified evidence status');
  }
  if(item.product_confirmed!==false||item.stock_confirmed!==false||item.price_confirmed!==false){
    throw new Error('Brave discovery incorrectly marked an unverified commercial fact as confirmed');
  }
}

console.log('BRAVE 3/4 — verify Collector run and candidates persisted in D1');
const saved=await request('/api/admin/collector/runs/'+encodeURIComponent(discovery.search_run_id));
if(saved.ok!==true||saved.run?.id!==discovery.search_run_id){
  throw new Error('Brave search run was not found in the authenticated D1 Collector projection');
}
const persisted=Array.isArray(saved.candidates)?saved.candidates:[];
if(persisted.length!==reported||Number(saved.run?.candidate_count)!==reported){
  throw new Error('D1 candidate count does not match the Brave search response');
}
const returnedUrls=new Set(returned.map(x=>new URL(x.source_url).href));
for(const candidate of persisted){
  if(candidate.source_type!=='search_result')throw new Error('Persisted Brave candidate has an unexpected source type');
  if(candidate.location!==null)throw new Error('Persisted search result has an unverified supplier location');
  if(!candidate.evidence_text?.includes('Mercado pesquisado: Angola')||
     !candidate.evidence_text?.includes('não comprova a localização')){
    throw new Error('Persisted candidate is missing its market attribution or location disclaimer');
  }
  if(!returnedUrls.has(candidate.source_url))throw new Error('Persisted D1 candidate did not match a returned Brave source URL');
  for(const key of ['phone','whatsapp','email','private_contact','private_contact_encrypted']){
    if(Object.prototype.hasOwnProperty.call(candidate,key)){
      throw new Error('Brave discovery exposed a private supplier contact field');
    }
  }
}

console.log('BRAVE 4/4 — controlled integration result');
console.log(JSON.stringify({
  brave_pilot:'PASS',
  environment:'staging',
  market:'AO',
  search_run_id:discovery.search_run_id,
  candidates_returned:returned.length,
  candidates_persisted:persisted.length,
  all_candidates_unverified:true,
  supplier_location_claimed:false,
  quota_units_consumed:1,
  checked_at:new Date().toISOString()
},null,2));
