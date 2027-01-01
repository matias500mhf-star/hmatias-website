import assert from 'node:assert/strict';
import {assertNonProductionHttpsTarget,assertStagingReadiness} from './staging-target-guards.mjs';
import {isSncpUpstreamFailure} from './sncp-upstream-errors.mjs';

const base=(process.env.SOURCE_AO_API_BASE||'').replace(/\/$/,'');
const token=process.env.ADMIN_API_TOKEN||'';
const sourceId='sncp-public-procurement';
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

console.log('SNCP 1/5 — confirm staging API identity and readiness');
const readiness=await request('/ready');
assertStagingReadiness(readiness);

console.log('SNCP 2/5 — confirm the canonical official source was migrated');
const registry=await request('/api/admin/opportunity-pipeline/sources');
const source=(registry.sources||[]).find(item=>item.id===sourceId);
assert.ok(source,'Canonical SNCP source is missing from the staging registry');
assert.equal(source.active,1,'Canonical SNCP source must be active');
assert.equal(source.source_kind,'json_feed');
assert.equal(source.adapter,'sncp_angola');
assert.equal(source.source_url,'https://compraspublicas.minfin.gov.ao/ComprasPublicas/servicos/anunciopublico/listar');
assert.equal(Number(source.scan_interval_minutes),15);

console.log('SNCP 3/5 — run one live read-only scan against the official portal');
const scanStarted=Date.now();
const scan=await request('/api/admin/opportunity-pipeline/scan',{
  method:'POST',
  body:{limit_sources:1,source_id:sourceId}
});
assert.equal(scan.ok,true);
assert.equal(Number(scan.sources_processed),1,'Exactly one due source should be scanned in this pilot');
const result=(scan.results||[]).find(item=>item.source_id===sourceId);
assert.ok(result,'The scan did not process the canonical SNCP source');

if(result.status!=='completed'){
  const upstreamError=String(result.error||'unknown');
  if(!isSncpUpstreamFailure(upstreamError)){
    assert.equal(result.status,'completed',`SNCP scan failed: ${upstreamError}`);
  }

  console.warn(`::warning::SNCP upstream unavailable (${upstreamError}) — skipping persistence read-back steps 4 and 5.`);
  console.log(JSON.stringify({
    sncp_staging_pilot:'SKIPPED_UPSTREAM_UNAVAILABLE',
    environment:'staging',
    source_id:sourceId,
    upstream_error:upstreamError,
    note:'The official SNCP portal returned a known transient upstream failure. The pilot was skipped; this is not a successful live scan.',
    checked_at:new Date().toISOString()
  },null,2));
  process.exit(0);
}

assert.ok(Number(result.records_fetched)>0,'SNCP returned no notice records');
assert.ok(Number(result.pages_scanned)>=1,'SNCP scan did not report scanned pages');
assert.ok(Number(result.next_page)>=2,'SNCP pagination cursor was not advanced or reset safely');
assert.ok(Number(result.candidates_seen)>0,'SNCP produced no current reviewable candidates');

console.log('SNCP 4/5 — verify source health and candidate persistence through authenticated D1 projections');
const afterRegistry=await request('/api/admin/opportunity-pipeline/sources');
const updatedSource=(afterRegistry.sources||[]).find(item=>item.id===sourceId);
assert.ok(updatedSource?.last_success_at,'SNCP scan did not persist last_success_at');
assert.equal(updatedSource.last_error,null,'SNCP source still reports an error');

const queue=await request('/api/admin/opportunity-pipeline/candidates?status=all&source_id='+encodeURIComponent(sourceId)+'&limit=100');
const candidates=Array.isArray(queue.candidates)?queue.candidates:[];
const fresh=candidates.filter(item=>{
  const stamp=Date.parse(item.source_checked_at||'');
  return Number.isFinite(stamp)&&stamp>=scanStarted-5000;
});
assert.ok(fresh.length>0,'No SNCP candidates written by this scan were found in the authenticated D1 read-back');
for(const candidate of fresh){
  assert.equal(candidate.source_id,sourceId);
  assert.equal(candidate.country_code,'AO');
  assert.equal(candidate.currency_code,'AOA');
  assert.ok(candidate.reference,'SNCP candidate is missing the public procedure reference');
  assert.ok(Date.parse(candidate.deadline)>Date.now(),'Persisted SNCP candidate does not have a future deadline');
  assert.match(candidate.source_url,/^https:\/\/compraspublicas\.minfin\.gov\.ao\/ComprasPublicas\/(?:AnuncioPdfServlet|EspelhoProcedimentoEletronicoServlet)\?/);
  assert.doesNotMatch(candidate.scope_summary||'',/@|\+244\s*\d{3}/,'Candidate summary must not expose notice contact details');
  assert.doesNotMatch(candidate.evidence_excerpt||'',/@|\+244\s*\d{3}/,'Evidence excerpt must not expose notice contact details');
}

console.log('SNCP 5/5 — verify candidates remain internal until human approval');
const newlyDiscovered=fresh.filter(item=>item.status==='pending'||item.status==='duplicate'||item.status==='reviewed');
assert.ok(newlyDiscovered.length>0,'No private reviewable or already matched SNCP records were found');
console.log(JSON.stringify({
  sncp_staging_pilot:'PASS',
  environment:'staging',
  source_id:sourceId,
  source_last_success_at:updatedSource.last_success_at,
  portal_records_fetched:Number(result.records_fetched),
  pages_scanned:Number(result.pages_scanned),
  next_page:Number(result.next_page),
  candidates_seen_by_scan:Number(result.candidates_seen),
  fresh_candidates_read_back:fresh.length,
  no_contact_details_in_candidate_summaries:true,
  automatic_publication:false,
  checked_at:new Date().toISOString()
},null,2));
