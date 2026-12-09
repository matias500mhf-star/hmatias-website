const base=(process.env.SOURCE_AO_API_BASE||'').replace(/\/$/,'');
const token=process.env.ADMIN_API_TOKEN||'';
if(!base||!token){
  console.error('Required: SOURCE_AO_API_BASE, ADMIN_API_TOKEN');
  process.exit(2);
}

const headers={accept:'application/json','content-type':'application/json'};
const adminHeaders={...headers,authorization:`Bearer ${token}`};

const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));

const request=async(path,{method='GET',body,admin=false}={})=>{
  const attempts=admin?8:1;
  let lastStatus=0;
  let lastData={};
  for(let attempt=1;attempt<=attempts;attempt++){
    const res=await fetch(base+path,{
      method,
      headers:admin?adminHeaders:headers,
      body:body?JSON.stringify(body):undefined
    });
    const data=await res.json().catch(()=>({}));
    if(res.ok) return data;
    lastStatus=res.status;
    lastData=data;
    if(!(admin&&res.status===401&&attempt<attempts)){
      throw new Error(`${method} ${path}: HTTP ${res.status} ${JSON.stringify(data)}`);
    }
    console.warn(`Transient staging admin 401 on ${method} ${path}; retry ${attempt}/${attempts-1}`);
    await sleep(2000);
  }
  throw new Error(`${method} ${path}: HTTP ${lastStatus} ${JSON.stringify(lastData)}`);
};

const ready=await request('/ready');
if(ready?.environment!=='staging'||ready?.ready!==true){
  throw new Error('Real acceptance must run only against ready staging');
}

async function runCase({name,query,quantity}){
  const created=await request('/api/admin/collector/runs',{
    method:'POST',
    admin:true,
    body:{query,location:'Luanda',quantity}
  });
  const runId=created?.run?.id;
  if(!runId) throw new Error(`${name}: collector run was not created`);

  const discovery=await request(`/api/admin/collector/runs/${encodeURIComponent(runId)}/discover`,{
    method:'POST',
    admin:true,
    body:{execute:true,limit:4}
  });
  if(!(discovery?.jobs||[]).length){
    throw new Error(`${name}: no Angola supplier sources were queued`);
  }
  if(Number(discovery?.processed||0)<1){
    throw new Error(`${name}: automatic discovery did not process any source`);
  }

  const state=await request(`/api/admin/collector/runs/${encodeURIComponent(runId)}/discovery`,{admin:true});
  const collector=await request(`/api/admin/collector/runs/${encodeURIComponent(runId)}`,{admin:true});
  // Supplier shortlist and direct contact channels are private operational data.
  // The acceptance drill must use the authenticated admin projection, never the public route.
  const mission=await request(
    '/api/admin/procurement-mission?q='+encodeURIComponent(query)+'&location=Luanda&quantity='+encodeURIComponent(quantity),
    {admin:true}
  );

  await request(`/api/admin/collector/runs/${encodeURIComponent(runId)}/finish`,{
    method:'POST',
    admin:true,
    body:{}
  });

  return {
    name,
    run_id:runId,
    discovery_jobs:(state?.jobs||[]).length,
    processed:Number(discovery?.processed||0),
    evidence:(state?.evidence||[]).length,
    web_candidates:(collector?.candidates||[]).length,
    mission_status:mission?.mission?.status||null,
    exact_matches:(mission?.mission?.exact_matches||[]).length,
    supplier_candidates:(mission?.mission?.supplier_candidates||[]).length,
    contactable_candidates:Number(mission?.mission?.contactable_candidates||0),
    fast_path:mission?.mission?.fast_path||null
  };
}

console.log('REAL 1/2 — cinta PP 9mm urgente');
const pp=await runCase({
  name:'pp_strapping_9mm',
  query:'cinta PP 9mm 1 rolo urgente',
  quantity:1
});
if(pp.supplier_candidates<1&&pp.web_candidates<1){
  throw new Error('PP acceptance: no supplier candidate found from curated or discovered sources');
}
if(pp.contactable_candidates<1){
  throw new Error('PP acceptance: no contactable supplier candidate found');
}

console.log('REAL 2/2 — formol 37% 1L urgente (manual compliance gate)');
const formaldehydeMission=await request(
  '/api/admin/procurement-mission?q='+encodeURIComponent('formol 37% 1L urgente')+'&location=Luanda&quantity=1',
  {admin:true}
);
const formaldehyde= {
  name:'formaldehyde_37_1l',
  mission_status:formaldehydeMission?.mission?.status||null,
  manual_review:formaldehydeMission?.mission?.manual_review||null,
  exact_matches:(formaldehydeMission?.mission?.exact_matches||[]).length,
  supplier_candidates:(formaldehydeMission?.mission?.supplier_candidates||[]).length,
  rfq_created:Boolean(formaldehydeMission?.mission?.rfq)
};
if(formaldehyde.mission_status!=='manual_compliance_review_required'
  ||formaldehyde.manual_review?.supplier_discovery_paused!==true
  ||formaldehyde.exact_matches!==0
  ||formaldehyde.supplier_candidates!==0
  ||formaldehyde.rfq_created){
  throw new Error('Formaldehyde acceptance: manual compliance gate did not block supplier discovery and RFQ generation');
}

console.log(JSON.stringify({
  acceptance:'PASS',
  environment:'staging',
  pp,
  formaldehyde,
  truth_rule:'Discovery evidence and supplier candidates do not confirm current stock or price. Commercial confirmation remains required.',
  checked_at:new Date().toISOString()
},null,2));
