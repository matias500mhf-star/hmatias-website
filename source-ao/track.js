(()=>{
  'use strict';
  const $=s=>document.querySelector(s);
  const english=(document.documentElement.lang||'').toLowerCase().startsWith('en');
  const copy=(pt,en)=>english?en:pt;
  const stages=['received','triage','sourcing','verifying','verified','quoted','awarded','purchased','delivered','completed'];
  let requestId='';
  let purchaseOrderId='';
  let token='';

  const apiBase=()=>String(window.SOURCE_AO_RUNTIME?.apiBase||'').replace(/\/$/,'');

  function readLink(){
    const hash=new URLSearchParams(location.hash.replace(/^#/,'')||'');
    const query=new URLSearchParams(location.search);
    const id=hash.get('id')||query.get('id')||'';
    const poId=hash.get('po')||query.get('po')||'';
    const access=hash.get('token')||query.get('token')||'';
    if(location.search&&(id||poId)&&access){
      const privateKey=id?'id':'po';
      history.replaceState(null,'',location.pathname+'#'+privateKey+'='+encodeURIComponent(id||poId)+'&token='+encodeURIComponent(access));
    }
    return {id,poId,access};
  }

  function fmtDate(value){
    if(!value) return '—';
    try{return new Intl.DateTimeFormat(english?'en-GB':'pt-AO',{dateStyle:'medium',timeStyle:'short'}).format(new Date(value));}catch{return value;}
  }

  function showError(title,message){
    $('#loadingState').hidden=true;
    $('#requestPanel').hidden=true;
    $('#poPanel').hidden=true;
    $('#errorTitle').textContent=title;
    $('#errorMessage').textContent=message;
    $('#errorState').hidden=false;
  }

  function renderTimeline(status){
    const currentIndex=stages.indexOf(status);
    document.querySelectorAll('#timeline li').forEach((li,index)=>{
      li.classList.toggle('complete',currentIndex>=0&&index<currentIndex);
      li.classList.toggle('current',currentIndex>=0&&index===currentIndex);
    });
    if(status==='closed'){
      document.querySelectorAll('#timeline li').forEach(li=>li.classList.remove('current'));
    }
  }

  function render(r){
    $('#publicRef').textContent=r.reference||'—';
    $('#requirement').textContent=r.requirement_text||'—';
    const labels=english?{received:'Received',triage:'In qualification',sourcing:'Sourcing in progress',verifying:'Under verification',verified:'Verified',quoted:'Quotation prepared',awarded:'Awarded',purchased:'Being purchased',delivered:'Delivered',completed:'Completed',closed:'Closed'}:{received:'Recebido',triage:'Em qualificação',sourcing:'Em sourcing',verifying:'Em verificação',verified:'Verificado',quoted:'Proposta preparada',awarded:'Adjudicado',purchased:'Em aquisição',delivered:'Entregue',completed:'Concluído',closed:'Encerrado'};
    $('#statusBadge').textContent=labels[r.status]||r.status||copy('Recebido','Received');
    $('#updatedAt').textContent=copy('Actualizado ','Updated ')+fmtDate(r.updated_at);
    $('#category').textContent=r.category||copy('A classificar','Unclassified');
    $('#specification').textContent=r.specification||copy('A confirmar','To be confirmed');
    $('#quantity').textContent=r.quantity==null?copy('A confirmar','To be confirmed'):[r.quantity,r.unit].filter(Boolean).join(' ');
    $('#location').textContent=r.location||'—';
    $('#neededBy').textContent=r.needed_by||copy('Não indicada','Not specified');
    $('#createdAt').textContent=fmtDate(r.created_at);
    $('#trackedItemList').replaceChildren();
    $('#trackedItems').hidden=!r.items?.length;
    for(const item of r.items||[]){const li=document.createElement('li');li.textContent=`${item.quantity} ${item.unit} · ${item.description}${item.specification?' — '+item.specification:''}`;$('#trackedItemList').append(li);}
    renderTimeline(r.status||'received');
    $('#loadingState').hidden=true;
    $('#errorState').hidden=true;
    $('#requestPanel').hidden=false;
  }

  function renderPurchaseOrder(po){
    const statuses=['PO_EMITIDA','CONFIRMADA','EM_PREPARACAO','EM_TRANSITO','DESEMBARACO','ENTREGUE'];
    const labels=english?{
      PO_EMITIDA:'PO issued',CONFIRMADA:'Confirmed',EM_PREPARACAO:'In preparation',
      EM_TRANSITO:'In transit',DESEMBARACO:'Customs clearance',ENTREGUE:'Delivered',CANCELADA:'Cancelled'
    }:{
      PO_EMITIDA:'PO emitida',CONFIRMADA:'Confirmada',EM_PREPARACAO:'Em preparação',
      EM_TRANSITO:'Em trânsito',DESEMBARACO:'Em desembaraço',ENTREGUE:'Entregue',CANCELADA:'Cancelada'
    };
    const compliance=english?{PENDENTE:'Pending',DIVERGENCIA:'Discrepancy',APROVADO:'Approved'}:{PENDENTE:'Pendente',DIVERGENCIA:'Em divergência',APROVADO:'Aprovado'};
    $('#poPublicCode').textContent=po.po_code||'—';
    $('#poStatusTitle').textContent=labels[po.tracking_status]||copy('Estado da Ordem de Compra','Purchase order status');
    $('#poStatusBadge').textContent=labels[po.tracking_status]||po.tracking_status||'—';
    $('#poUpdatedAt').textContent=copy('Actualizado ','Updated ')+fmtDate(po.updated_at);
    $('#poLastUpdate').textContent=fmtDate(po.updated_at);
    $('#poEstimatedDelivery').textContent=po.estimated_delivery||copy('A confirmar','To be confirmed');
    $('#poCompliance').textContent=compliance[po.three_way_match_status]||copy('Pendente','Pending');
    const index=statuses.indexOf(po.tracking_status);
    document.querySelectorAll('#poTimeline li').forEach((li,i)=>{
      li.classList.toggle('complete',index>=0&&i<index);
      li.classList.toggle('current',index>=0&&i===index);
    });
    $('#poCancelledNote').hidden=po.tracking_status!=='CANCELADA';
    $('#loadingState').hidden=true;
    $('#errorState').hidden=true;
    $('#requestPanel').hidden=true;
    $('#poPanel').hidden=false;
  }

  async function load(){
    const link=readLink();
    requestId=link.id;
    purchaseOrderId=link.poId;
    token=link.access;
    if((!requestId&&!purchaseOrderId)||!token){
      showError(copy('Link incompleto.','Incomplete link.'),copy('Use o link privado recebido quando o pedido foi registado.','Use the private link provided when the request was registered.'));
      return;
    }
    if(requestId&&purchaseOrderId){
      showError(copy('Link inválido.','Invalid link.'),copy('O endereço não pode identificar um RFQ e uma Ordem de Compra ao mesmo tempo.','A link cannot identify both an RFQ and a purchase order at the same time.'));
      return;
    }
    if(!/^https?:\/\//i.test(apiBase())){
      showError(copy('Acompanhamento ainda não disponível.','Tracking is not available yet.'),copy('O ambiente SOURCE AO ainda não está ligado ao backend.','The SOURCE AO environment is not connected to the backend.'));
      return;
    }
    const controller=new AbortController();
    const timeout=setTimeout(()=>controller.abort(),8000);
    try{
      const endpoint=purchaseOrderId
        ?'/api/purchase-orders/'+encodeURIComponent(purchaseOrderId)
        :'/api/sourcing-requests/'+encodeURIComponent(requestId);
      const response=await fetch(apiBase()+endpoint+'?token='+encodeURIComponent(token),{
        cache:'no-store',signal:controller.signal,headers:{accept:'application/json'}
      });
      const payload=await response.json().catch(()=>null);
      if(!response.ok){
        if(response.status===403||response.status===401) throw Object.assign(new Error('invalid_token'),{status:response.status});
        if(response.status===404) throw Object.assign(new Error('not_found'),{status:404});
        throw Object.assign(new Error('request_failed'),{status:response.status});
      }
      if(purchaseOrderId){
        if(payload?.ok!==true||!payload.purchase_order)throw new Error('invalid_response');
        renderPurchaseOrder(payload.purchase_order);
      }else{
        if(!payload?.request)throw new Error('invalid_response');
        render(payload.request);
      }
    }catch(error){
      if(error.status===403||error.status===401) showError(copy('Link privado inválido.','Invalid private link.'),copy('A chave deste endereço não corresponde ao pedido.','The key in this link does not match the request.'));
      else if(error.status===404) showError(copy('Pedido não encontrado.','Request not found.'),copy('A referência não existe ou deixou de estar disponível.','The reference does not exist or is no longer available.'));
      else showError(copy('Não foi possível carregar o pedido.','Unable to load the request.'),copy('Verifique a ligação e tente novamente.','Check your connection and try again.'));
    }finally{clearTimeout(timeout);}
  }

  window.addEventListener('pagehide',()=>{requestId='';purchaseOrderId='';token='';});
  document.addEventListener('DOMContentLoaded',load,{once:true});
})();
