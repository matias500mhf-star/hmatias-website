import {assertNonProductionHttpsTarget,assertStagingApiTarget,assertStagingReadiness,parseStagingAdditionalOrigins} from './staging-target-guards.mjs';
const base=(process.env.SOURCE_AO_API_BASE||'').replace(/\/$/,'');
if(!base){console.error('SOURCE_AO_API_BASE is required');process.exit(2)}
assertStagingApiTarget(base,'SOURCE_AO_API_BASE');
console.log('Staging API target:',new URL(base).origin);

const fail=message=>{throw new Error(message)};
const assertJsonResponse=(response,path)=>{
  const contentType=(response.headers.get('content-type')||'').toLowerCase();
  if(!contentType.includes('application/json')&&!contentType.includes('+json')) {
    fail(`${path}: expected a JSON content type, received ${contentType||'no content type'}`);
  }
};
const get=async path=>{
  const res=await fetch(base+path,{headers:{accept:'application/json'},cache:'no-store'});
  if(!res.ok) fail(`${path}: HTTP ${res.status}`);
  assertJsonResponse(res,path);
  const data=await res.json().catch(()=>fail(`${path}: invalid JSON`));
  return data;
};

const health=await get('/health');
if(!health||health.ok!==true) fail('/health did not return ok=true');

const ready=await get('/ready');
if(!ready||ready.ready!==true||ready.ok!==true) fail('/ready did not confirm staging readiness');
assertStagingReadiness(ready);
if(!ready.checks?.configuration||!ready.checks?.database||!ready.checks?.rate_limits||!ready.checks?.contact_retention) fail('/ready security/database/retention checks did not all pass');
if(process.env.SOURCE_AO_SMOKE_PREFLIGHT_ONLY==='true') {
  console.log('Staging target, health and readiness preflight passed; candidate functional checks remain mandatory after the reviewed Worker deployment.');
  process.exit(0);
}
if(process.env.SOURCE_AO_SMOKE_SKIP_INTAKE_CONFIG==='true') {
  console.log('Lead-intake endpoint smoke deferred until after the reviewed staging API Worker deploy; the full check remains mandatory post-deploy.');
} else {
  const configuredPreviewOrigin='https://pr-327.hmatias-pr316-preview.pages.dev';
  const additionalOrigins=parseStagingAdditionalOrigins(process.env.SOURCE_AO_STAGING_ADDITIONAL_ORIGINS||'');
  const leadOrigin=additionalOrigins.includes(configuredPreviewOrigin)
    ?configuredPreviewOrigin
    :(process.env.SOURCE_AO_STAGING_PUBLIC_ORIGIN||'').trim();
  if(!leadOrigin) fail('An approved SOURCE AO staging public origin is required for secure website lead intake smoke');
  assertNonProductionHttpsTarget(leadOrigin,'SOURCE_AO staging smoke origin');
  const leadConfigResponse=await fetch(base+'/api/website-leads/config',{
    headers:{accept:'application/json',origin:new URL(leadOrigin).origin},
    cache:'no-store',
    signal:AbortSignal.timeout(10000)
  });
  if(!leadConfigResponse.ok) {
    const error=await leadConfigResponse.clone().json().catch(()=>({}));
    const code=typeof error?.error?.code==='string'?(' ('+error.error.code+')'):'';
    fail('/api/website-leads/config: HTTP '+leadConfigResponse.status+code);
  }
  if(leadConfigResponse.headers.get('access-control-allow-origin')!==leadOrigin) {
    fail('/api/website-leads/config did not return the exact staging CORS origin');
  }
  assertJsonResponse(leadConfigResponse,'/api/website-leads/config');
  const leadConfig=await leadConfigResponse.json().catch(()=>fail('/api/website-leads/config: invalid JSON'));
  if(leadConfig?.ok!==true||leadConfig?.enabled!==true||
    typeof leadConfig.turnstileSiteKey!=='string'||
    !/^[0-9A-Za-z_-]{8,180}$/.test(leadConfig.turnstileSiteKey)) {
    fail('secure website lead intake is not enabled with a valid Turnstile site key in staging');
  }
  
  const publicIntakeResponse=await fetch(base+'/api/public-intake/config',{
    headers:{accept:'application/json',origin:new URL(leadOrigin).origin},
    cache:'no-store',
    signal:AbortSignal.timeout(10000)
  });
  if(!publicIntakeResponse.ok) {
    const body=await publicIntakeResponse.clone().text().catch(()=>'<unreadable response body>');
    const headers={
      content_type:publicIntakeResponse.headers.get('content-type'),
      server:publicIntakeResponse.headers.get('server'),
      cf_ray:publicIntakeResponse.headers.get('cf-ray'),
      request_id:publicIntakeResponse.headers.get('x-request-id'),
      release:publicIntakeResponse.headers.get('x-source-ao-release')
    };
    console.error('Public intake diagnostic:',JSON.stringify({
      target:new URL(base).origin,
      status:publicIntakeResponse.status,
      headers,
      body:body.slice(0,2000)
    },null,2));
    fail('/api/public-intake/config: HTTP '+publicIntakeResponse.status);
  }
  if(publicIntakeResponse.headers.get('access-control-allow-origin')!==leadOrigin) {
    fail('/api/public-intake/config did not return the exact staging CORS origin');
  }
  assertJsonResponse(publicIntakeResponse,'/api/public-intake/config');
  const publicIntake=await publicIntakeResponse.json().catch(()=>fail('/api/public-intake/config: invalid JSON'));
  if(publicIntake?.ok!==true||publicIntake?.enabled!==true||
    publicIntake.turnstileSiteKey!==leadConfig.turnstileSiteKey) {
    fail('shared public intake is not ready with the same staging Turnstile site key');
  }
}


const search=await get('/api/search?q='+encodeURIComponent('PVC pipe 110 mm')+'&location='+encodeURIComponent('Luanda'));
if(!search||typeof search!=='object') fail('/api/search returned an invalid payload');

const rows=Array.isArray(search.results)?search.results:Array.isArray(search.matches)?search.matches:[];
for(const row of rows){
  // Interrupted synthetic pilots are cleaned from D1 during manual Staging deploy.
  // They are never treated as curated, commercially confirmed catalogue evidence.
  if(typeof row.id==='string'&&row.id.startsWith('item_test_staging_')) continue;
  const status=row.verification_status||row.status||'';
  if(['supplier_confirmed','in_stock_confirmed'].includes(status)){
    if(!row.verified_at&&!row.last_verified_at) fail('confirmed search result has no verification timestamp');
    if(!row.supplier?.id||!row.verification?.source_type||!row.verification?.verified_at) fail('confirmed search result has no safe supplier/source provenance');
    if(Object.prototype.hasOwnProperty.call(row,'evidence_reference')) fail('public result exposed private evidence reference');
  }
}

const diamondSearch=await get('/api/search?q='+encodeURIComponent('discos diamantados 115 mm')+'&location='+encodeURIComponent('Luanda'));
const diamondIds=['item-carbodiam-pantera-115','item-carbodiam-pantera-neutre-115','item-carbodiam-crack-chaser-115'];
const diamondRows=(diamondSearch.results||[]).filter(row=>diamondIds.includes(row.id));
if(diamondIds.some(id=>!diamondRows.some(row=>row.id===id))) fail('one or more exact Carbodiam 115 mm catalogue references are missing from staging D1');
if(diamondRows.some(row=>row.category!=='diamond-tools'||row.status!=='discovered')) fail('Portugal catalogue references must remain discovered, not imply stock in Luanda');
if(diamondRows.some(row=>['supplier','price','quantity_reported','evidence_reference'].some(key=>Object.prototype.hasOwnProperty.call(row,key)))) fail('diamond tools public result exposed private supplier/commercial fields');

const exactSkuChecks=[
 ['9194','item-carbodiam-sku-pantera-pantera-125-ref-9194'],
 ['15449','item-carbodiam-sku-neutre-pantera-neutre-125-ref-15449'],
 ['11603','item-carbodiam-sku-crack-crack-chaser-125-ref-11603'],
 ['14491','item-carbodiam-sku-acier-acier-300-h20-ref-14491'],
 ['19722','item-carbodiam-sku-beton-beton-400-ref-19722'],
 ['13745','item-carbodiam-sku-betonsol-beton-sol-600-1-ref-13745'],
 ['5182','item-carbodiam-sku-incisor-incisor-125-ref-5182']
];
for(const [reference,itemId] of exactSkuChecks){
  const byReference=await get('/api/search?q='+encodeURIComponent(reference)+'&location='+encodeURIComponent('Portugal'));
  const result=(byReference.results||[]).find(row=>row.id===itemId);
  if(!result||!['source_checked','needs_reconfirmation'].includes(result.status)) fail('Carbodiam factory reference '+reference+' missing or has no source-traceable catalogue record in staging D1');
  if(result.verification?.source_type!=='supplier_official_channel'||!result.verification?.verified_at||!result.verification?.expires_at) fail('Carbodiam factory reference '+reference+' has no dated official-source provenance');
  const local=await get('/api/search?q='+encodeURIComponent(reference)+'&location='+encodeURIComponent('Luanda'));
  const localResult=(local.results||[]).find(row=>row.id===itemId);
  if(!localResult||localResult.status!=='discovered') fail('Portugal catalogue reference '+reference+' incorrectly implies current Luanda stock');
}
const proforSearch=await get('/api/search?q='+encodeURIComponent('coroa diamantada PROFOR')+'&location='+encodeURIComponent('Portugal'));
const proforItem=(proforSearch.results||[]).find(row=>row.id==='item-crown-family-carbodiam-profor');
if(!proforItem||!['source_checked','needs_reconfirmation'].includes(proforItem.status)||proforItem.verification?.source_type!=='supplier_official_channel'||!proforItem.verification?.verified_at||!proforItem.verification?.expires_at) fail('Carbodiam PROFOR crown family is missing or has no dated official-source provenance in staging D1');

const grindingSearch=await get('/api/search?q='+encodeURIComponent('copos de desbaste diamantados')+'&location='+encodeURIComponent('Luanda'));
const grindingItem=(grindingSearch.results||[]).find(row=>row.id==='item-synvor-diamond-grinding-cups');
if(!grindingItem||grindingItem.status!=='discovered') fail('Diamond grinding-cup family is missing or incorrectly marked as locally available');

const wekaSearch=await get('/api/search?q='+encodeURIComponent('WEKA DK17')+'&location='+encodeURIComponent('Portugal'));
if(!(wekaSearch.results||[]).some(row=>row.id==='item-weka-dk17')) fail('WEKA DK17 model is not searchable in staging D1');

const panteraReference=await get('/api/search?q=9193&location=Portugal');
const pantera=(panteraReference.results||[]).find(row=>row.id==='item-carbodiam-pantera-115');
if(!pantera||!['source_checked','needs_reconfirmation'].includes(pantera.status)||pantera.verification?.source_type!=='supplier_official_channel'||!pantera.verification?.verified_at||!pantera.verification?.expires_at) fail('Carbodiam PANTERA factory reference 9193 is not source-traceable');
if(pantera.status==='in_stock_confirmed') fail('official catalogue entry must not be treated as confirmed stock');

const formolMission=await get('/api/procurement-mission?q='+encodeURIComponent('formol 37% 1L urgente')+'&location='+encodeURIComponent('Luanda'));
if(formolMission?.mission?.interpretation?.item_id!=='item-formaldehyde') fail('formaldehyde acceptance case was not interpreted correctly');
if(formolMission.mission.status!=='manual_compliance_review_required'||formolMission.mission.manual_review?.required!==true||formolMission.mission.manual_review?.supplier_discovery_paused!==true) fail('formaldehyde mission must pause supplier discovery pending manual compliance review');
if((formolMission.mission.exact_matches||[]).length||(formolMission.mission.product_matches||[]).length||(formolMission.mission.supplier_candidates||[]).length||formolMission.mission.rfq) fail('formaldehyde manual-review mission exposed product matches, suppliers or an RFQ before compliance approval');

const strapMission=await get('/api/procurement-mission?q='+encodeURIComponent('cinta PP 9mm 1 rolo urgente')+'&location='+encodeURIComponent('Luanda'));
if(strapMission?.mission?.interpretation?.item_id!=='item-packaging-strapping') fail('PP strapping acceptance case was not interpreted correctly');
if(!(strapMission.mission.requirement?.specifications||[]).includes('9mm')) fail('PP strapping acceptance case lost the 9 mm specification');
if(!strapMission.mission.rfq?.pt||!strapMission.mission.rfq?.en) fail('PP strapping acceptance case did not produce bilingual supplier-request text');
if(Object.hasOwn(strapMission.mission,'supplier_candidates')||Object.hasOwn(strapMission.mission,'fast_path')||Object.hasOwn(strapMission.mission,'contactable_candidates')) fail('public PP strapping mission exposed private supplier shortlist or contact routing');

const opportunities=await get('/api/opportunities');
const opps=Array.isArray(opportunities)?opportunities:(opportunities.results||opportunities.opportunities||[]);
for(const opp of opps){
  if(opp.status==='active'&&opp.deadline&&new Date(opp.deadline).getTime()<Date.now()) fail(`expired opportunity exposed as active: ${opp.id||opp.title}`);
  if(!opp.source_url) fail(`opportunity has no traceable source: ${opp.id||opp.title}`);
}

console.log(JSON.stringify({
  staging:'PASS',
  base,
  health:true,
  ready:true,
  website_leads:true,
  public_intake:true,
  search_results:rows.length,
  formaldehyde_exact_matches:formolMission.mission.exact_matches.length,
  pp_strapping_public_matches:(strapMission.mission.product_matches||[]).length,
  opportunities:opps.length,
  checked_at:new Date().toISOString()
},null,2));
