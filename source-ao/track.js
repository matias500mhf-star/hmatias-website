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

  function formatProposalAmount(value){
    const amount=Number(value);if(!Number.isFinite(amount))return '—';
    try{return new Intl.NumberFormat(english?'en-GB':'pt-AO',{minimumFractionDigits:2,maximumFractionDigits:2}).format(amount)+' Kz';}catch{return String(value)+' Kz';}
  }
  function renderPublicProposal(payload){
    const panel=$('#proposalPanel');if(!panel)return;
    const proposal=payload?.proposal;if(!payload?.available||!proposal){panel.hidden=true;return;}
    panel.hidden=false;
    const status=proposal.status||'sent';
    const labels=english?{sent:'Sent',revised:'Revised',accepted:'Accepted',rejected:'Declined',expired:'Expired'}:{sent:'Enviada',revised:'Revista',accepted:'Aceite',rejected:'Recusada',expired:'Expirada'};
    $('#proposalStatus').textContent=labels[status]||status;
    $('#proposalReference').textContent=proposal.proposal_reference||'—';
    $('#proposalTotal').textContent=formatProposalAmount(proposal.total_price_aoa);
    $('#proposalValidity').textContent=proposal.expires_at?fmtDate(proposal.expires_at):copy('Não indicada','Not specified');
    $('#proposalDelivery').textContent=proposal.delivery_location||'—';
    $('#proposalRequiredBy').textContent=proposal.requested_by||copy('Não indicado','Not specified');
    $('#proposalPayment').textContent=proposal.terms?.payment_terms||'—';
    $('#proposalDeliveryTerms').textContent=proposal.terms?.delivery_terms||'—';
    $('#proposalTax').textContent=proposal.terms?.tax_treatment||'—';
    const list=$('#proposalItems');list.replaceChildren();
    for(const item of proposal.items||[]){const li=document.createElement('li');li.textContent=[item.description,item.quantity==null?'':(item.quantity+' '+(item.unit||'')).trim(),item.specification||''].filter(Boolean).join(' · ');list.append(li);}
    const notes=$('#proposalCustomerNotes');notes.textContent=proposal.customer_notes||'';notes.hidden=!proposal.customer_notes;
    const actionsAllowed=['sent','revised'].includes(status);
    $('#proposalDecisionActions').hidden=!actionsAllowed;
    $('#proposalAccept').disabled=!actionsAllowed;$('#proposalReject').disabled=!actionsAllowed;
    const feedback=$('#proposalFeedback');
    feedback.textContent=proposal.decision_at?copy('Decisão registada em ','Decision recorded on ')+fmtDate(proposal.decision_at):
      status==='expired'?copy('O prazo de validade desta proposta terminou.','This proposal has expired.'):
      status==='accepted'?copy('Proposta aceite. A HMATIAS dará seguimento às verificações para emissão da Ordem de Compra.','Proposal accepted. HMATIAS will proceed with purchase-order checks.'):
      status==='rejected'?copy('Esta proposta foi recusada. Contacte a HMATIAS para rever as condições.','This proposal was declined. Contact HMATIAS to discuss the terms.'):'';
  }
  async function loadPublicProposal(){
    if(!requestId||purchaseOrderId||!token||!apiBase())return;
    try{
      const response=await fetch(apiBase()+'/api/sourcing-requests/'+encodeURIComponent(requestId)+'/proposal?token='+encodeURIComponent(token),{cache:'no-store',headers:{accept:'application/json'}});
      const payload=await response.json().catch(()=>null);
      if(response.ok&&payload?.ok===true)renderPublicProposal(payload);
      else if(response.status===401||response.status===403||response.status===404)renderPublicProposal({available:false});
    }catch{renderPublicProposal({available:false});}
  }
  async function submitProposalDecision(decision){
    if(!requestId||!token||!apiBase())return;
    const prompt=decision==='accepted'?copy('Confirma a aceitação desta proposta?','Do you confirm acceptance of this proposal?'):copy('Confirma a recusa desta proposta?','Do you confirm declining this proposal?');
    if(!window.confirm(prompt))return;
    const accept=$('#proposalAccept'),reject=$('#proposalReject'),feedback=$('#proposalFeedback');
    accept.disabled=true;reject.disabled=true;feedback.textContent=copy('A registar a decisão…','Recording your decision…');
    try{
      const response=await fetch(apiBase()+'/api/sourcing-requests/'+encodeURIComponent(requestId)+'/proposal/decision?token='+encodeURIComponent(token),{method:'POST',cache:'no-store',headers:{'content-type':'application/json',accept:'application/json'},body:JSON.stringify({decision})});
      const payload=await response.json().catch(()=>null);
      if(!response.ok||payload?.ok!==true){
        const code=payload?.error?.code||'decision_failed';
        feedback.textContent=code==='proposal_expired'?copy('O prazo de validade terminou. Contacte a HMATIAS.','The proposal has expired. Contact HMATIAS.'):code==='proposal_already_decided'?copy('Esta proposta já recebeu uma decisão. Actualize a página.','This proposal already has a decision. Refresh the page.'):copy('Não foi possível registar a decisão. Actualize a página e tente novamente.','The decision could not be recorded. Refresh the page and try again.');
        return;
      }
      await loadPublicProposal();
      feedback.textContent=decision==='accepted'?copy('Aceitação registada. A HMATIAS dará seguimento às verificações para emissão da Ordem de Compra.','Acceptance recorded. HMATIAS will proceed with purchase-order checks.'):copy('Recusa registada. A equipa HMATIAS foi informada.','Decline recorded. The HMATIAS team has been informed.');
    }catch{feedback.textContent=copy('Falha de ligação. A decisão não foi confirmada. Tente novamente.','Connection failed. The decision was not confirmed. Please try again.');}
    finally{const active=['sent','revised'].includes($('#proposalStatus').textContent);accept.disabled=!active;reject.disabled=!active;}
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
        await loadPublicProposal();
      }
    }catch(error){
      if(error.status===403||error.status===401) showError(copy('Link privado inválido.','Invalid private link.'),copy('A chave deste endereço não corresponde ao pedido.','The key in this link does not match the request.'));
      else if(error.status===404) showError(copy('Pedido não encontrado.','Request not found.'),copy('A referência não existe ou deixou de estar disponível.','The reference does not exist or is no longer available.'));
      else showError(copy('Não foi possível carregar o pedido.','Unable to load the request.'),copy('Verifique a ligação e tente novamente.','Check your connection and try again.'));
    }finally{clearTimeout(timeout);}
  }

  $('#proposalAccept')?.addEventListener('click',()=>void submitProposalDecision('accepted'));
  $('#proposalReject')?.addEventListener('click',()=>void submitProposalDecision('rejected'));
  window.addEventListener('pagehide',()=>{requestId='';purchaseOrderId='';token='';});
  document.addEventListener('DOMContentLoaded',load,{once:true});
})();
