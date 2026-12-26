(()=>{
  'use strict';
  const form=document.getElementById('sourceAoSearchForm');
  const queryInput=document.getElementById('sourceAoSearchQuery');
  const locationInput=document.getElementById('sourceAoSearchLocation');
  const quantityInput=document.getElementById('sourceAoSearchQuantity');
  const priorityInput=document.getElementById('sourceAoSearchPriority');
  const missionSummary=document.getElementById('sourceAoMissionSummary');
  const statusNode=document.getElementById('sourceAoSearchStatus');
  const categoriesNode=document.getElementById('sourceAoSearchCategories');
  const resultsNode=document.getElementById('sourceAoSearchResults');
  const moreWrap=document.getElementById('sourceAoSearchMoreWrap');
  const moreButton=document.getElementById('sourceAoSearchMore');
  if(!form||!queryInput||!locationInput||!quantityInput||!priorityInput||!missionSummary||!statusNode||!categoriesNode||!resultsNode||!moreWrap||!moreButton)return;

  const isEn=String(document.documentElement.lang||'').toLowerCase().startsWith('en');
  const runtime=()=>window.SOURCE_AO_RUNTIME||{};
  const categoryNames={
    construction:isEn?'Construction & interiors':'Construção e interiores',
    'hvac-electrical':isEn?'HVAC & electrical':'Climatização e eletricidade',
    'tools-equipment':isEn?'Tools & equipment':'Ferramentas e equipamentos',
    'cleaning-facilities':isEn?'Cleaning & facilities':'Limpeza e facilities',
    'services-contractors':isEn?'Services & contractors':'Serviços e empreiteiros',
    'industrial-supply':isEn?'Industrial, PPE & consumables':'Indústria, EPI e consumíveis',
    'diamond-tools':isEn?'Diamond tools':'Ferramentas diamantadas',
    'measurement-instruments':isEn?'Measurement instruments':'Instrumentos de medição',
    other:isEn?'Other requirement':'Outra necessidade'
  };
  const statusNames={
    discovered:isEn?'Verification required':'Requer verificação',
    supplier_candidate:isEn?'Potential supplier — unconfirmed':'Fornecedor potencial — por confirmar',
    recently_seen:isEn?'Recently seen':'Informação recente',
    source_checked:isEn?'Source checked':'Fonte verificada',
    supplier_confirmed:isEn?'Supplier confirmed':'Fornecedor confirmado',
    in_stock_confirmed:isEn?'Stock confirmed':'Stock confirmado',
    needs_reconfirmation:isEn?'Needs reconfirmation':'Requer nova confirmação',
    unavailable:isEn?'Unavailable':'Indisponível'
  };
  const sourceDescription=source=>{
    if(source==='production-api')return isEn?'Official production catalogue':'Catálogo oficial de produção';
    if(source==='staging-api')return isEn?'Staging catalogue':'Catálogo de staging';
    if(source==='staging-static-fallback')return isEn?'Published staging snapshot':'Snapshot público de staging';
    return isEn?'Static preview catalogue':'Catálogo estático de pré-visualização';
  };
  const sourceNotice=source=>{
    if(source==='static-preview')return isEn
      ?'static preview catalogue (not a D1 search)'
      :'catálogo estático de pré-visualização (não consulta a D1)';
    if(source==='staging-static-fallback')return isEn
      ?'staging static snapshot (live API unavailable; not a D1 search)'
      :'snapshot estático de staging (API indisponível; não consulta a D1)';
    return sourceDescription(source);
  };
  const safeText=value=>String(value||'').trim();
  const make=(tag,className,text)=>{
    const node=document.createElement(tag);
    if(className)node.className=className;
    if(text!=null)node.textContent=text;
    return node;
  };
  let sequence=0;
  let catalogue=null;
  let selectedCategory='all';
  let currentRows=[];
  let visibleCount=0;
  const pageSize=12;

  function deadlineValue(){
    if(priorityInput.value==='urgent')return 'urgent';
    if(priorityInput.value==='this-week'){
      const date=new Date();
      date.setDate(date.getDate()+6);
      const year=date.getFullYear();
      const month=String(date.getMonth()+1).padStart(2,'0');
      const day=String(date.getDate()).padStart(2,'0');
      return year+'-'+month+'-'+day;
    }
    return '';
  }

  function quotationUrl(row){
    const destination=new URL(isEn?'/en/source-ao/smart-rfq/':'/source-ao/smart-rfq/',window.location.origin);
    destination.searchParams.set('request',safeText(row.name));
    destination.searchParams.set('location',safeText(locationInput.value)||'Luanda');
    destination.searchParams.set('lang',isEn?'en':'pt');
    const quantity=safeText(quantityInput.value);
    if(quantity && Number.isFinite(Number(quantity)) && Number(quantity)>0){
      destination.searchParams.set('quantity',quantity);
    }
    if(priorityInput.value==='urgent')destination.searchParams.set('urgency','urgent');
    if(priorityInput.value==='this-week'){
      const deadline=deadlineValue();
      if(deadline)destination.searchParams.set('needed_by',deadline);
    }
    if(row.type==='item'&&row.id){
      destination.searchParams.set('item',row.id);
      if(row.category)destination.searchParams.set('category',row.category);
      if(row.specification)destination.searchParams.set('specification',row.specification);
      if(row.unit)destination.searchParams.set('unit',row.unit);
    }else{
      destination.searchParams.set('category','services-contractors');
    }
    return destination.pathname+destination.search;
  }

  function renderMissionSummary(mission){
    missionSummary.replaceChildren();
    missionSummary.hidden=false;
    const interpretation=mission?.interpretation||{};
    const heading=make('strong','',isEn?'Structured requirement':'Necessidade estruturada');
    const category=interpretation[isEn?'label_en':'label_pt']||interpretation.category|| (isEn?'General sourcing':'Sourcing geral');
    const details=make('p','',isEn
      ?'Category: '+category+'. Priority: '+(mission.urgency==='urgent'?'urgent':'standard')+'. The request is not registered by this search.'
      :'Categoria: '+category+'. Prioridade: '+(mission.urgency==='urgent'?'urgente':'normal')+'. Esta pesquisa não regista o pedido.');
    const truth=make('p','',isEn
      ?'Supplier, stock, price and delivery remain subject to direct commercial verification.'
      :'Fornecedor, disponibilidade, preço e entrega continuam sujeitos a validação comercial directa.');
    missionSummary.append(heading,details,truth);
    if(mission.status==='manual_compliance_review_required'){
      const review=make('p','',isEn
        ?'This requirement needs a manual compliance review before supplier discovery.'
        :'Este requisito necessita de revisão manual de conformidade antes de qualquer pesquisa de fornecedores.');
      missionSummary.appendChild(review);
    }
  }

  function renderRows(rows){
    currentRows=rows;
    visibleCount=Math.min(pageSize,rows.length);
    resultsNode.replaceChildren();
    if(!rows.length){
      resultsNode.hidden=false;
      moreWrap.hidden=true;
      resultsNode.appendChild(make('p','source-live-search-empty',isEn
        ?'No matching public catalogue references were found. Try another family or submit the exact requirement to HMATIAS.'
        :'Não foram encontradas referências nesta família. Experimente outra família ou envie a necessidade exacta à HMATIAS.'));
      return;
    }
    resultsNode.hidden=false;
    renderVisibleRows();
  }

  function renderVisibleRows(){
    resultsNode.replaceChildren();
    currentRows.slice(0,visibleCount).forEach(row=>{
      const card=make('article','source-search-result');
      const copy=make('div','source-search-result-copy');
      const category=categoryNames[row.category]||safeText(row.category)||(isEn?'Supply reference':'Referência de fornecimento');
      copy.appendChild(make('small','',category));
      copy.appendChild(make('h3','',safeText(row.name)));
      const details=[safeText(row.specification),safeText(row.unit)].filter(Boolean).join(' · ');
      if(details)copy.appendChild(make('p','',details));
      copy.appendChild(make('span','source-search-result-status',statusNames[row.status]||statusNames.discovered));
      const link=make('a','source-search-result-action',isEn?'Request quotation ↗':'Pedir cotação ↗');
      link.href=quotationUrl(row);
      card.append(copy,link);
      resultsNode.appendChild(card);
    });
    moreWrap.hidden=visibleCount>=currentRows.length;
    if(!moreWrap.hidden){
      const remaining=currentRows.length-visibleCount;
      moreButton.textContent=isEn
        ?('Show more references ('+remaining+' remaining)')
        :('Ver mais referências ('+remaining+' restantes)');
    }
  }

  moreButton.addEventListener('click',()=>{
    visibleCount=Math.min(currentRows.length,visibleCount+pageSize);
    renderVisibleRows();
  });
  function updateCategoryButtons(){
    categoriesNode.querySelectorAll('button[data-category]').forEach(button=>{
      button.setAttribute('aria-pressed',button.dataset.category===selectedCategory?'true':'false');
    });
  }

  function showCategory(category){
    if(!catalogue)return;
    missionSummary.hidden=true;
    selectedCategory=category;
    updateCategoryButtons();
    queryInput.value='';
    const rows=catalogue.items
      .filter(item=>category==='all'||item.category===category)
      .map(item=>({
        type:'item',
        id:item.id,
        name:isEn?(item.name||item.name_pt):(item.name_pt||item.name),
        category:item.category,
        specification:isEn?(item.specification||''):(item.specification_pt||item.specification||''),
        unit:item.unit||'',
        status:'discovered'
      }));
    const categoryLabel=category==='all'
      ?(isEn?'all published supply families':'todas as famílias publicadas')
      :(catalogue.taxonomy.find(item=>item.id===category)?.[isEn?'name_en':'name_pt']||categoryNames[category]||category);
    renderRows(rows);
    statusNode.textContent=isEn
      ?(rows.length+' public catalogue references · '+categoryLabel+'. Source: '+sourceNotice(catalogue.source)+'. This is not a stock, price or delivery confirmation.')
      :(rows.length+' referências públicas do catálogo · '+categoryLabel+'. Fonte: '+sourceNotice(catalogue.source)+'. Não constitui confirmação de stock, preço ou entrega.');
  }

  function renderCategories(data){
    categoriesNode.replaceChildren();
    categoriesNode.setAttribute('aria-busy','false');
    const counts=new Map();
    data.items.forEach(item=>counts.set(item.category,(counts.get(item.category)||0)+1));
    const addButton=(id,label,count)=>{
      const button=make('button','',label);
      button.type='button';
      button.dataset.category=id;
      button.setAttribute('aria-pressed','false');
      button.appendChild(make('span','',String(count)));
      categoriesNode.appendChild(button);
      button.addEventListener('click',()=>showCategory(id));
    };
    addButton('all',isEn?'All families':'Todas as famílias',data.items.length);
    data.taxonomy
      .filter(category=>(counts.get(category.id)||0)>0)
      .sort((a,b)=>String(isEn?a.name_en:a.name_pt).localeCompare(String(isEn?b.name_en:b.name_pt),isEn?'en':'pt'))
      .forEach(category=>addButton(
        category.id,
        isEn?(category.name_en||category.name_pt):(category.name_pt||category.name_en),
        counts.get(category.id)||0
      ));
    selectedCategory='all';
    updateCategoryButtons();
  }

  form.addEventListener('submit',async event=>{
    event.preventDefault();
    const query=safeText(queryInput.value);
    const locationValue=safeText(locationInput.value)||'Luanda';
    const quantity=safeText(quantityInput.value);
    if(query.length<2)return;
    if(quantity && (!Number.isFinite(Number(quantity))||Number(quantity)<=0||Number(quantity)>1e9)){
      quantityInput.setCustomValidity(isEn?'Enter a quantity greater than zero.':'Indique uma quantidade superior a zero.');
      quantityInput.reportValidity();
      return;
    }
    quantityInput.setCustomValidity('');
    const current=++sequence;
    selectedCategory='all';
    updateCategoryButtons();
    statusNode.textContent=isEn?'Searching the published catalogue…':'A pesquisar no catálogo publicado…';
    resultsNode.hidden=true;
    moreWrap.hidden=true;
    missionSummary.hidden=true;
    try{
      let missionPayload=null;
      let missionUnavailable=false;
      if(window.SourceAOAPI.isConfigured()){
        const deadline=priorityInput.value==='urgent'?'urgent':deadlineValue();
        try{
          missionPayload=await window.SourceAOAPI.procurementMission(query,locationValue,{neededBy:deadline,quantity:quantity||null});
          if(current!==sequence)return;
          if(!missionPayload?.ok||!missionPayload.mission)throw new Error('procurement_mission_unavailable');
          if(missionPayload.mission.status==='manual_compliance_review_required'){
            resultsNode.hidden=true;
            moreWrap.hidden=true;
            statusNode.textContent=isEn
              ?'This requirement needs manual compliance review. Catalogue search is paused; contact HMATIAS for review.'
              :'Esta necessidade exige revisão manual de conformidade. A pesquisa do catálogo fica suspensa; contacte a HMATIAS para avaliação.';
            renderMissionSummary(missionPayload.mission);
            return;
          }
        }catch(error){
          if(String(runtime().environment||'preview')==='production')throw error;
          missionPayload=null;
          missionUnavailable=true;
        }
      }

      const payload=await window.SourceAOAPI.search(query,locationValue);
      if(current!==sequence)return;
      if(!payload?.ok||!Array.isArray(payload.results))throw new Error('invalid_search_response');
      renderRows(payload.results);
      const count=payload.results.length;
      statusNode.textContent=isEn
        ?(count+' public references · Source: '+sourceNotice(payload.source)+'. Supplier, stock, price and delivery require commercial confirmation.')
        :(count+' referências públicas · Fonte: '+sourceNotice(payload.source)+'. Fornecedor, stock, preço e entrega exigem confirmação comercial.');
      if(missionPayload){
        renderMissionSummary(missionPayload.mission);
      }else if(missionUnavailable||payload.source==='staging-static-fallback'){
        missionSummary.hidden=false;
        missionSummary.textContent=isEn
          ?'Staging fallback: the public catalogue snapshot was searched, but live screening is unavailable. This search does not register a request or confirm supplier, stock, price or delivery.'
          :'Alternativa de staging: foi pesquisado o snapshot público do catálogo, mas a análise live está indisponível. Esta pesquisa não regista o pedido nem confirma fornecedor, stock, preço ou entrega.';
      }else{
        missionSummary.hidden=false;
        missionSummary.textContent=isEn
          ?'Preview mode: quantity and priority will be carried into Smart RFQ. This search does not register a request or confirm stock.'
          :'Modo de pré-visualização: quantidade e prioridade seguem para o Smart RFQ. Esta pesquisa não regista o pedido nem confirma disponibilidade.';
      }
    }catch{
      if(current!==sequence)return;
      resultsNode.hidden=true;
      moreWrap.hidden=true;
      statusNode.textContent=isEn
        ?'The catalogue search or structured review is temporarily unavailable. Submit the exact requirement through Smart RFQ.'
        :'A pesquisa do catálogo ou a análise estruturada está temporariamente indisponível. Envie a necessidade exacta através do Smart RFQ.';
      missionSummary.hidden=false;
      missionSummary.textContent=isEn
        ?'The public search has been paused because the structured review could not be completed.'
        :'A pesquisa pública foi suspensa porque não foi possível concluir a análise estruturada.';
    }
  });

  async function initialise(){
    categoriesNode.setAttribute('aria-busy','true');
    try{
      catalogue=await window.SourceAOAPI.catalogue();
      if(!catalogue?.ok||!Array.isArray(catalogue.items)||!Array.isArray(catalogue.taxonomy)){
        throw new Error('invalid_public_catalogue');
      }
      renderCategories(catalogue);
      statusNode.textContent=isEn
        ?(catalogue.items.length+' public references available. Source: '+sourceNotice(catalogue.source)+'. Search by name or browse supply families.')
        :(catalogue.items.length+' referências públicas disponíveis. Fonte: '+sourceNotice(catalogue.source)+'. Pesquise pelo nome ou consulte as famílias de fornecimento.');
    }catch{
      categoriesNode.setAttribute('aria-busy','false');
      categoriesNode.replaceChildren(make('span','source-live-search-categories-loading',
        isEn?'Supply categories are temporarily unavailable. Use catalogue search below.':'As famílias de fornecimento estão temporariamente indisponíveis. Utilize a pesquisa abaixo.'));
      statusNode.textContent=isEn
        ?'The public catalogue could not be loaded. You can still try a direct search or submit an exact requirement through Smart RFQ.'
        :'Não foi possível carregar o catálogo público. Pode tentar a pesquisa directa ou enviar a necessidade exacta pelo Smart RFQ.';
    }
  }

  initialise();
})();