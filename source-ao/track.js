(()=>{
  'use strict';
  const $=s=>document.querySelector(s);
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
    try{return new Intl.DateTimeFormat('pt-AO',{dateStyle:'medium',timeStyle:'short'}).format(new Date(value));}catch{return value;}
  }

  function showError(title,message){
    $('#loadingState').hidden=true;
    $('#requestPanel').hidden=true;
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
    const labels={received:'Recebido',triage:'Em qualificação',sourcing:'Em sourcing',verifying:'Em verificação',verified:'Verificado',quoted:'Proposta preparada',awarded:'Adjudicado',purchased:'Em aquisição',delivered:'Entregue',completed:'Concluído',closed:'Encerrado'};
    $('#statusBadge').textContent=labels[r.status]||r.status||'Recebido';
    $('#updatedAt').textContent='Atualizado '+fmtDate(r.updated_at);
    $('#category').textContent=r.category||'A classificar';
    $('#specification').textContent=r.specification||'A confirmar';
    $('#quantity').textContent=r.quantity==null?'A confirmar':[r.quantity,r.unit].filter(Boolean).join(' ');
    $('#location').textContent=r.location||'—';
    $('#neededBy').textContent=r.needed_by||'Não indicada';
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
    const labels={
      PO_EMITIDA:'PO emitida',CONFIRMADA:'Confirmada',EM_PREPARACAO:'Em preparação',
      EM_TRANSITO:'Em trânsito',DESEMBARACO:'Em desembaraço',ENTREGUE:'Entregue',CANCELADA:'Cancelada'
    };
    const compliance={
      PENDENTE:'Pendente',DIVERGENCIA:'Em divergência',APROVADO:'Aprovado'
    };
    $('#poPublicCode').textContent=po.po_code||'—';
    $('#poStatusTitle').textContent=labels[po.tracking_status]||'Estado da Ordem de Compra';
    $('#poStatusBadge').textContent=labels[po.tracking_status]||po.tracking_status||'—';
    $('#poUpdatedAt').textContent='Actualizado '+fmtDate(po.updated_at);
    $('#poLastUpdate').textContent=fmtDate(po.updated_at);
    $('#poEstimatedDelivery').textContent=po.estimated_delivery||'A confirmar';
    $('#poCompliance').textContent=compliance[po.three_way_match_status]||'Pendente';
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
      showError('Link incompleto.','Use o link privado recebido quando o pedido foi registado.');
      return;
    }
    if(requestId&&purchaseOrderId){
      showError('Link inválido.','O endereço não pode identificar um RFQ e uma Ordem de Compra ao mesmo tempo.');
      return;
    }
    if(!/^https?:\/\//i.test(apiBase())){
      showError('Tracking ainda não disponível.','O ambiente Source AO ainda não está ligado ao backend.');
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
      if(error.status===403||error.status===401) showError('Link privado inválido.','A chave deste endereço não corresponde ao pedido.');
      else if(error.status===404) showError('Pedido não encontrado.','A referência não existe ou deixou de estar disponível.');
      else showError('Não foi possível carregar o pedido.','Verifique a ligação e tente novamente.');
    }finally{clearTimeout(timeout);}
  }

  window.addEventListener('pagehide',()=>{requestId='';purchaseOrderId='';token='';});
  document.addEventListener('DOMContentLoaded',load,{once:true});
})();
