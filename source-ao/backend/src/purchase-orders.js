import {isAdmin,sha256Hex} from './sourcing.js';

const CURRENCIES=new Set(['AOA','USD','EUR','ZAR']);
const PO_STATUSES=new Set([
  'PO_EMITIDA','CONFIRMADA','EM_PREPARACAO','EM_TRANSITO',
  'DESEMBARACO','ENTREGUE','CANCELADA'
]);
const MATCH_STATUSES=new Set(['PENDENTE','DIVERGENCIA','APROVADO']);
const MATCH_TRANSITIONS={
  PENDENTE:new Set(['PENDENTE','DIVERGENCIA','APROVADO']),
  DIVERGENCIA:new Set(['DIVERGENCIA','PENDENTE','APROVADO']),
  APROVADO:new Set(['APROVADO','DIVERGENCIA'])
};
const PO_TRANSITIONS={
  PO_EMITIDA:new Set(['PO_EMITIDA','CONFIRMADA','CANCELADA']),
  CONFIRMADA:new Set(['CONFIRMADA','EM_PREPARACAO','CANCELADA']),
  EM_PREPARACAO:new Set(['EM_PREPARACAO','EM_TRANSITO','CANCELADA']),
  EM_TRANSITO:new Set(['EM_TRANSITO','DESEMBARACO','ENTREGUE','CANCELADA']),
  DESEMBARACO:new Set(['DESEMBARACO','EM_TRANSITO','ENTREGUE','CANCELADA']),
  ENTREGUE:new Set(['ENTREGUE']),
  CANCELADA:new Set(['CANCELADA'])
};

function headers(env){
  return {
    'content-type':'application/json; charset=utf-8',
    'cache-control':'no-store',
    'access-control-allow-origin':env.PUBLIC_ORIGIN||'https://comercialhmatiasps.com',
    'access-control-allow-methods':'GET,POST,OPTIONS',
    'access-control-allow-headers':'content-type,authorization'
  };
}
function json(env,data,status=200){return new Response(JSON.stringify(data),{status,headers:headers(env)});}
function fail(env,status,code,message){return json(env,{ok:false,error:{code,message}},status);}
function nowIso(){return new Date().toISOString();}
function makeId(){return 'po_'+crypto.randomUUID();}
function makeToken(){return crypto.randomUUID().replace(/-/g,'')+crypto.randomUUID().replace(/-/g,'');}
function publicCode(){
  const year=new Date().getUTCFullYear();
  const suffix=crypto.randomUUID().replace(/-/g,'').slice(0,12).toUpperCase();
  return 'PO-'+year+'-'+suffix;
}
function secureEqual(a,b){
  if(typeof a!=='string'||typeof b!=='string'||a.length!==b.length)return false;
  let diff=0;
  for(let i=0;i<a.length;i++)diff|=a.charCodeAt(i)^b.charCodeAt(i);
  return diff===0;
}
function cleanText(value,max,{required=false}={}){
  if(value==null&&!required)return {ok:true,value:null};
  if(typeof value!=='string'&&typeof value!=='number')return {ok:false,value:null};
  const result=String(value).trim();
  if(result.length>max||(required&&!result))return {ok:false,value:null};
  return {ok:true,value:result||null};
}
function parseDate(value){
  if(value==null||value==='')return {ok:true,value:null};
  if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(value))return {ok:false,value:null};
  const parsed=new Date(value+'T00:00:00.000Z');
  if(!Number.isFinite(parsed.getTime())||parsed.toISOString().slice(0,10)!==value)return {ok:false,value:null};
  return {ok:true,value};
}
function amountMinor(value){
  if(!['string','number'].includes(typeof value))return null;
  const raw=String(value).trim();
  if(!/^\d{1,12}(?:\.\d{1,2})?$/.test(raw))return null;
  const amount=Number(raw);
  if(!Number.isFinite(amount)||amount<=0)return null;
  const minor=Math.round(amount*100);
  return Number.isSafeInteger(minor)&&minor>0?minor:null;
}
function documentRef(value){
  if(value==null||value==='')return {ok:true,value:null};
  if(typeof value!=='string')return {ok:false,value:null};
  const clean=value.trim();
  if(clean.length>200||! /^[A-Za-z0-9][A-Za-z0-9._:/-]{0,199}$/.test(clean)||clean.split('/').includes('..')){
    return {ok:false,value:null};
  }
  return {ok:true,value:clean};
}
function poProjection(row){
  return {
    id:row.id,po_code:row.po_code,request_id:row.request_id,
    currency:row.currency,total_amount:Number(row.total_amount_minor)/100,
    supplier_ref:row.supplier_ref,tracking_status:row.tracking_status,
    estimated_delivery:row.estimated_delivery,logistics_notes:row.logistics_notes,
    created_at:row.created_at,updated_at:row.updated_at,
    po_document_ref:row.po_document_ref||null,
    delivery_note_document_ref:row.delivery_note_document_ref||null,
    invoice_document_ref:row.invoice_document_ref||null,
    certificates_document_ref:row.certificates_document_ref||null,
    three_way_match_status:row.three_way_match_status||'PENDENTE',
    verified_by:row.verified_by||null,verified_at:row.verified_at||null,
    verification_notes:row.verification_notes||null
  };
}

export async function createPurchaseOrder(request,env,requestId){
  if(!isAdmin(request,env))return fail(env,401,'unauthorized','Admin authorization required.');
  if(!/^sr_[0-9a-f-]{36}$/.test(requestId||''))return fail(env,400,'invalid_request_id','Invalid sourcing request identifier.');
  if(!(request.headers.get('content-type')||'').includes('application/json'))return fail(env,415,'json_required','A JSON body is required.');
  let data;
  try{data=await request.json();}catch{return fail(env,400,'invalid_json','Invalid JSON body.');}
  if(!data||typeof data!=='object'||Array.isArray(data))return fail(env,400,'invalid_request','Invalid purchase order payload.');
  const source=await env.SOURCE_AO_DB.prepare('SELECT id,status FROM sourcing_requests WHERE id=?').bind(requestId).first();
  if(!source)return fail(env,404,'request_not_found','Sourcing request does not exist.');
  if(!['awarded','purchased'].includes(source.status)){
    return fail(env,409,'request_not_awarded','A purchase order can only be created after the sourcing request has been awarded.');
  }

  const currency=String(data.currency||'AOA').trim().toUpperCase();
  if(!CURRENCIES.has(currency))return fail(env,400,'invalid_currency','Unsupported purchase order currency.');
  const totalMinor=amountMinor(data.total_amount);
  if(totalMinor==null)return fail(env,400,'invalid_amount','Purchase order total must be positive and have no more than two decimal places.');
  const supplier=cleanText(data.supplier_ref,160);
  const notes=cleanText(data.logistics_notes,1200);
  const delivery=parseDate(data.estimated_delivery);
  if(!supplier.ok||!notes.ok||!delivery.ok)return fail(env,400,'invalid_fields','Check supplier reference, logistics notes and estimated delivery date.');
  const initialStatus=String(data.tracking_status||'PO_EMITIDA').trim().toUpperCase();
  if(initialStatus!=='PO_EMITIDA')return fail(env,400,'invalid_initial_status','A new purchase order must start in PO_EMITIDA.');
  const status='PO_EMITIDA';
  let poCode=data.po_code==null||data.po_code===''?publicCode():String(data.po_code).trim().toUpperCase();
  if(!/^PO-\d{4}-[A-Z0-9]{4,12}$/.test(poCode))return fail(env,400,'invalid_po_code','PO code must follow PO-YYYY-XXXX format.');
  const id=makeId(),token=makeToken(),tokenHash=await sha256Hex(token),timestamp=nowIso();
  try{
    await env.SOURCE_AO_DB.batch([
      env.SOURCE_AO_DB.prepare(`
        INSERT INTO sourcing_purchase_orders(
          id,request_id,po_code,access_token_hash,currency,total_amount_minor,supplier_ref,
          tracking_status,estimated_delivery,logistics_notes,created_at,updated_at
        ) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)
      `).bind(id,requestId,poCode,tokenHash,currency,totalMinor,supplier.value,status,delivery.value,notes.value,timestamp,timestamp),
      env.SOURCE_AO_DB.prepare(`
        INSERT INTO sourcing_purchase_order_compliance(purchase_order_id,three_way_match_status,updated_at)
        VALUES(?,'PENDENTE',?)
      `).bind(id,timestamp)
    ]);
  }catch(error){
    const reason=error instanceof Error?error.message:'';
    if(/UNIQUE constraint failed/.test(reason)){
      return fail(env,409,'po_code_conflict','Purchase order could not be created. Check whether the PO code already exists.');
    }
    return fail(env,503,'purchase_order_registration_unavailable','The purchase order could not be registered. Please retry.');
  }
  return json(env,{ok:true,purchase_order:{
    id,po_code:poCode,request_id:requestId,currency,total_amount:Number(totalMinor)/100,
    tracking_status:status,estimated_delivery:delivery.value,created_at:timestamp,
    tracking_path:`/api/purchase-orders/${id}?token=${token}`,
    tracking_page_path:`/source-ao/track.html#po=${id}&token=${token}`
  }},201);
}

export async function listPurchaseOrders(request,env,requestId){
  if(!isAdmin(request,env))return fail(env,401,'unauthorized','Admin authorization required.');
  if(!/^sr_[0-9a-f-]{36}$/.test(requestId||''))return fail(env,400,'invalid_request_id','Invalid sourcing request identifier.');
  const source=await env.SOURCE_AO_DB.prepare('SELECT id FROM sourcing_requests WHERE id=?').bind(requestId).first();
  if(!source)return fail(env,404,'request_not_found','Sourcing request does not exist.');
  const rows=await env.SOURCE_AO_DB.prepare(`
    SELECT p.*,c.po_document_ref,c.delivery_note_document_ref,c.invoice_document_ref,
      c.certificates_document_ref,c.three_way_match_status,c.verified_by,c.verified_at,
      c.verification_notes
    FROM sourcing_purchase_orders p
    LEFT JOIN sourcing_purchase_order_compliance c ON c.purchase_order_id=p.id
    WHERE p.request_id=? ORDER BY p.created_at DESC
  `).bind(requestId).all();
  return json(env,{ok:true,results:(rows.results||[]).map(poProjection)});
}

export async function updatePurchaseOrder(request,env,poId){
  if(!isAdmin(request,env))return fail(env,401,'unauthorized','Admin authorization required.');
  if(!/^po_[0-9a-f-]{36}$/.test(poId||''))return fail(env,400,'invalid_po_id','Invalid purchase order identifier.');
  if(!(request.headers.get('content-type')||'').includes('application/json'))return fail(env,415,'json_required','A JSON body is required.');
  let data;
  try{data=await request.json();}catch{return fail(env,400,'invalid_json','Invalid JSON body.');}
  if(!data||typeof data!=='object'||Array.isArray(data))return fail(env,400,'invalid_request','Invalid purchase order update.');
  const current=await env.SOURCE_AO_DB.prepare('SELECT * FROM sourcing_purchase_orders WHERE id=?').bind(poId).first();
  if(!current)return fail(env,404,'purchase_order_not_found','Purchase order does not exist.');
  const status=data.tracking_status===undefined?current.tracking_status:String(data.tracking_status).trim().toUpperCase();
  if(!PO_STATUSES.has(status))return fail(env,400,'invalid_status','Unsupported purchase order status.');
  if(!PO_TRANSITIONS[current.tracking_status]?.has(status)){
    return fail(env,409,'invalid_status_transition','The purchase order cannot move backwards or leave a final status.');
  }
  const supplier=data.supplier_ref===undefined?{ok:true,value:current.supplier_ref}:cleanText(data.supplier_ref,160);
  const notes=data.logistics_notes===undefined?{ok:true,value:current.logistics_notes}:cleanText(data.logistics_notes,1200);
  const delivery=data.estimated_delivery===undefined?{ok:true,value:current.estimated_delivery}:parseDate(data.estimated_delivery);
  if(!supplier.ok||!notes.ok||!delivery.ok)return fail(env,400,'invalid_fields','Check supplier reference, logistics notes and estimated delivery date.');
  const timestamp=nowIso();
  await env.SOURCE_AO_DB.prepare(`
    UPDATE sourcing_purchase_orders SET supplier_ref=?,tracking_status=?,estimated_delivery=?,
      logistics_notes=?,updated_at=? WHERE id=?
  `).bind(supplier.value,status,delivery.value,notes.value,timestamp,poId).run();
  return json(env,{ok:true,purchase_order:{
    id:poId,po_code:current.po_code,tracking_status:status,
    estimated_delivery:delivery.value,updated_at:timestamp
  }});
}

export async function updatePurchaseOrderCompliance(request,env,poId){
  if(!isAdmin(request,env))return fail(env,401,'unauthorized','Admin authorization required.');
  if(!/^po_[0-9a-f-]{36}$/.test(poId||''))return fail(env,400,'invalid_po_id','Invalid purchase order identifier.');
  if(!(request.headers.get('content-type')||'').includes('application/json'))return fail(env,415,'json_required','A JSON body is required.');
  let data;
  try{data=await request.json();}catch{return fail(env,400,'invalid_json','Invalid JSON body.');}
  if(!data||typeof data!=='object'||Array.isArray(data))return fail(env,400,'invalid_request','Invalid compliance update.');
  const exists=await env.SOURCE_AO_DB.prepare('SELECT id FROM sourcing_purchase_orders WHERE id=?').bind(poId).first();
  if(!exists)return fail(env,404,'purchase_order_not_found','Purchase order does not exist.');
  const existing=await env.SOURCE_AO_DB.prepare(
    'SELECT * FROM sourcing_purchase_order_compliance WHERE purchase_order_id=?'
  ).bind(poId).first();
  const fields={};
  for(const name of ['po_document_ref','delivery_note_document_ref','invoice_document_ref','certificates_document_ref']){
    fields[name]=documentRef(data[name]===undefined?existing?.[name]:data[name]);
    if(!fields[name].ok)return fail(env,400,'invalid_document_reference','A document reference is invalid.');
  }
  const previousStatus=existing?.three_way_match_status||'PENDENTE';
  const status=String(data.three_way_match_status??previousStatus).trim().toUpperCase();
  if(!MATCH_STATUSES.has(status))return fail(env,400,'invalid_match_status','Unsupported 3-Way Matching status.');
  if(!MATCH_TRANSITIONS[previousStatus]?.has(status))return fail(env,409,'invalid_match_transition','The 3-Way Matching record cannot return from approval to pending.');
  const documentKeys=['po_document_ref','delivery_note_document_ref','invoice_document_ref','certificates_document_ref'];
  const documentsChanged=Boolean(existing)&&documentKeys.some(key=>fields[key].value!==(existing[key]||null));
  const notesChanged=data.verification_notes!==undefined&&data.verification_notes!==(existing?.verification_notes||null);
  const reviewNeedsReattribution=status!=='PENDENTE'&&(
    !existing||status!==previousStatus||documentsChanged||notesChanged
  );
  const reviewerInput=status==='PENDENTE'
    ?null
    :(data.verified_by===undefined||data.verified_by===null||data.verified_by===''
      ?(reviewNeedsReattribution?null:existing?.verified_by)
      :data.verified_by);
  const reviewer=cleanText(reviewerInput,120,{required:reviewNeedsReattribution});
  const notes=cleanText(data.verification_notes===undefined?existing?.verification_notes:data.verification_notes,1200,{required:status==='DIVERGENCIA'});
  if(!reviewer.ok||!notes.ok)return fail(env,400,'invalid_review','A new named reviewer is required whenever a compliance decision, document reference or discrepancy note changes. A discrepancy note is also required.');
  if(status==='APROVADO'&&['po_document_ref','delivery_note_document_ref','invoice_document_ref'].some(key=>!fields[key].value)){
    return fail(env,409,'three_documents_required','PO, delivery note and invoice references are required before approving the 3-Way Matching record.');
  }
  const verifiedAt=status==='APROVADO'?(approvalNeedsReverification?nowIso():(existing?.verified_at||nowIso())):null;
  const updatedAt=nowIso();
  await env.SOURCE_AO_DB.prepare(`
    INSERT INTO sourcing_purchase_order_compliance(
      purchase_order_id,po_document_ref,delivery_note_document_ref,invoice_document_ref,
      certificates_document_ref,three_way_match_status,verified_by,verified_at,
      verification_notes,updated_at
    ) VALUES(?,?,?,?,?,?,?,?,?,?)
    ON CONFLICT(purchase_order_id) DO UPDATE SET
      po_document_ref=excluded.po_document_ref,
      delivery_note_document_ref=excluded.delivery_note_document_ref,
      invoice_document_ref=excluded.invoice_document_ref,
      certificates_document_ref=excluded.certificates_document_ref,
      three_way_match_status=excluded.three_way_match_status,
      verified_by=excluded.verified_by,verified_at=excluded.verified_at,
      verification_notes=excluded.verification_notes,updated_at=excluded.updated_at
  `).bind(poId,fields.po_document_ref.value,fields.delivery_note_document_ref.value,
    fields.invoice_document_ref.value,fields.certificates_document_ref.value,status,
    reviewer.value,verifiedAt,notes.value,updatedAt).run();
  return json(env,{ok:true,compliance:{
    purchase_order_id:poId,three_way_match_status:status,verified_by:reviewer.value,
    verified_at:verifiedAt,updated_at:updatedAt
  }});
}

export async function getPublicPurchaseOrder(request,env,poId){
  if(!/^po_[0-9a-f-]{36}$/.test(poId||''))return fail(env,404,'purchase_order_not_found','Purchase order does not exist.');
  const token=new URL(request.url).searchParams.get('token')||'';
  if(!token)return fail(env,401,'access_token_required','Private purchase order tracking token is required.');
  const row=await env.SOURCE_AO_DB.prepare(`
    SELECT p.id,p.po_code,p.access_token_hash,
      p.tracking_status,p.estimated_delivery,p.updated_at,
      c.three_way_match_status
    FROM sourcing_purchase_orders p
    LEFT JOIN sourcing_purchase_order_compliance c ON c.purchase_order_id=p.id
    WHERE p.id=?
  `).bind(poId).first();
  if(!row)return fail(env,404,'purchase_order_not_found','Purchase order does not exist.');
  const suppliedHash=await sha256Hex(token);
  if(!secureEqual(suppliedHash,row.access_token_hash))return fail(env,403,'invalid_access_token','Private purchase order tracking token is invalid.');
  return json(env,{ok:true,type:'PO',purchase_order:{
    id:row.id,po_code:row.po_code,
    tracking_status:row.tracking_status,estimated_delivery:row.estimated_delivery,
    three_way_match_status:row.three_way_match_status||'PENDENTE',updated_at:row.updated_at
  }});
}
