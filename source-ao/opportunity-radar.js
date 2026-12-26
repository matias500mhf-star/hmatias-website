(()=>{
  'use strict';
  const $=s=>document.querySelector(s);
  const $$=s=>[...document.querySelectorAll(s)];
  let area='all';
  let format='all';
  let query='';
  let market='AO';
  let opportunities=[];
  let lang=document.documentElement?.lang==='en'?'en':'pt';
  let localById=new Map();
  let syncState='idle';
  let lastSyncAt=null;
  let backendAutomation=null;
  let refreshing=false;
  const AUTO_REFRESH_MS=5*60*1000;

  const copy={
    pt:{
      live:'Feed ativo',
      liveUpdating:'A sincronizar',
      liveFallback:'Sem ligação',
      apiNotConfigured:'API de staging não configurada',noLiveData:'O feed público será ligado quando o ambiente de staging estiver configurado.',
      back:'← Source AO',
      eyebrow:'SOURCE AO · RADAR DE OPORTUNIDADES',
      title:'Encontre oportunidades.\nSaiba quais analisar primeiro.',
      lead:'O Radar organiza anúncios públicos por prazo, setor, localização e compatibilidade com o perfil da HMATIAS. Abra a fonte e confirme os requisitos antes de avançar.',
      engineState:'Triagem comercial',
      statActive:'Oportunidades ativas',statActiveNote:'com prazo válido',
      statPendingFeed:'Feed de oportunidades ainda não ligado.',statPendingCompatibility:'Compatibilidade',statPendingDeadline:'Prazo de análise',statPendingCalculation:'Calculado após ligação e validação do feed de oportunidades.',
      statHighFit:'Alta compatibilidade',statHighFitNote:'compatibilidade ≥80/100',
      statUrgent:'Ação urgente',statUrgentNote:'≤ 5 dias',
      statMarkets:'Mercado',statMarketsNote:'Angola',
      currentEyebrow:'ANÁLISE COMERCIAL',currentTitle:'Oportunidades para analisar',
      currentLead:'A lista considera o prazo, a compatibilidade com o perfil da HMATIAS e a confiança na fonte. A participação depende da análise dos documentos e dos requisitos do procedimento.',
      marketLabel:'MERCADO',areaLabel:'ÁREA',formatLabel:'FORMATO',marketAll:'Todos',
      searchLabel:'PESQUISAR',searchPlaceholder:'Ex.: canalização, pintura, manutenção…',
      filterAll:'Todas',areaConstruction:'Construção',areaFacilities:'Manutenção de instalações',areaPlumbing:'Canalização',areaElectrical:'Elétrica / HVAC',areaSupply:'Fornecimento',areaSubcontracting:'Subcontratação',
      formatAll:'Todos',formatRfq:'Pedido de cotação',filterTender:'Concurso',
      nextAction:'PRÓXIMA AÇÃO',actionPrepare:'Rever requisitos e preparar candidatura',actionSupply:'Confirmar custo e fornecedor',actionPartner:'Validar capacidade e parceiro',actionVerify:'Abrir fonte e validar elegibilidade',actionMonitor:'Monitorizar e reconfirmar',
      workspaceTitle:'Fila de oportunidades para analisar',
      loading:'A carregar oportunidades…',empty:'Nenhuma oportunidade ativa neste filtro.',
      refreshNow:'Atualizar agora',refreshing:'A atualizar…',
      syncing:'A sincronizar oportunidades com a API…',
      liveSynced:'Oportunidades sincronizadas com a API',
      liveUnavailable:'Ligação à API temporariamente indisponível',
      autoRefresh:'Atualização automática a cada 5 min',
      fallbackNote:'A mostrar os dados mais recentes disponíveis; nova tentativa automática dentro de 5 min',
      sourcesChecked:'fontes consultadas',
      fit:'Compatibilidade',confidence:'Confiança na fonte',sourceChecked:'Fonte verificada',deadline:'Prazo',
      priorityHigh:'Prioridade alta',priorityMedium:'Avaliar',priorityLow:'Monitorizar',
      openSource:'Abrir fonte →',analyse:'Analisar oportunidade',map:'Ver no Google Maps ↗',
      signalFresh:'Fonte recente',signalAged:'Rever fonte',signalRef:'Referência',signalDeadline:'Prazo confirmado',details:'Detalhes da análise',
      serviceBy:'Um serviço da HMATIAS',
      disclaimer:'Compatibilidade e confiança na fonte são sinais de triagem; não garantem elegibilidade ou adjudicação. Confirme a fonte original, os documentos do procedimento e os requisitos de qualificação.'
    },
    en:{
      live:'Live feed',
      liveUpdating:'Syncing',
      liveFallback:'Not connected',
      apiNotConfigured:'Staging API not configured',noLiveData:'The public feed will be enabled when the staging environment is configured.',
      back:'← Source AO',
      eyebrow:'SOURCE AO · OPPORTUNITY RADAR',
      title:'Find opportunities.\nKnow which ones to review first.',
      lead:'The Radar organises public notices by deadline, sector, location and relevance to HMATIAS. Open the source and confirm requirements before taking action.',
      engineState:'Commercial triage',
      statActive:'Active opportunities',statActiveNote:'valid deadline',
      statPendingFeed:'Opportunity feed is not connected yet.',statPendingCompatibility:'Compatibility',statPendingDeadline:'Deadline review',statPendingCalculation:'Calculated after the opportunity feed is connected and validated.',
      statHighFit:'High compatibility',statHighFitNote:'compatibility ≥80/100',
      statUrgent:'Urgent action',statUrgentNote:'≤ 5 days',
      statMarkets:'Market',statMarketsNote:'Angola',
      currentEyebrow:'COMMERCIAL REVIEW',currentTitle:'Opportunities to review',
      currentLead:'The list considers deadlines, relevance to HMATIAS and source confidence. Participation depends on reviewing the procedure documents and qualification requirements.',
      marketLabel:'MARKET',areaLabel:'AREA',formatLabel:'FORMAT',marketAll:'All',
      searchLabel:'SEARCH',searchPlaceholder:'E.g. plumbing, painting, maintenance…',
      filterAll:'All',areaConstruction:'Construction',areaFacilities:'Facilities',areaPlumbing:'Plumbing',areaElectrical:'Electrical / HVAC',areaSupply:'Supply',areaSubcontracting:'Subcontracting',
      formatAll:'All',formatRfq:'Quote request',filterTender:'Tender',
      nextAction:'NEXT ACTION',actionPrepare:'Review requirements and prepare bid',actionSupply:'Confirm cost and supplier',actionPartner:'Validate capacity and partner',actionVerify:'Open source and validate eligibility',actionMonitor:'Monitor and reconfirm',
      workspaceTitle:'Opportunity review queue',
      loading:'Loading opportunities…',empty:'No active opportunity in this filter.',
      refreshNow:'Refresh now',refreshing:'Refreshing…',
      syncing:'Syncing opportunities with the API…',
      liveSynced:'Opportunities synced with the API',
      liveUnavailable:'API connection temporarily unavailable',
      autoRefresh:'Automatic refresh every 5 min',
      fallbackNote:'Showing the latest available data; automatic retry within 5 min',
      sourcesChecked:'sources reviewed',
      fit:'Compatibility',confidence:'Source confidence',sourceChecked:'Source checked',deadline:'Deadline',
      priorityHigh:'High priority',priorityMedium:'Assess',priorityLow:'Monitor',
      openSource:'Open source →',analyse:'Analyse opportunity',map:'Open in Google Maps ↗',
      signalFresh:'Recent source',signalAged:'Recheck source',signalRef:'Reference',signalDeadline:'Deadline confirmed',details:'Analysis details',
      serviceBy:'A service by HMATIAS',
      disclaimer:'Compatibility and source confidence are screening signals; they do not guarantee eligibility or award. Verify the original source, procedure documents and qualification requirements.'
    }
  };

  const t=key=>copy[lang][key]||key;
  const fmt=value=>new Intl.DateTimeFormat(lang==='pt'?'pt-PT':'en-GB',{day:'2-digit',month:'short',year:'numeric',timeZone:'Africa/Luanda'}).format(new Date(value));
  const clock=value=>new Intl.DateTimeFormat(lang==='pt'?'pt-PT':'en-GB',{hour:'2-digit',minute:'2-digit',timeZone:'Africa/Luanda'}).format(new Date(value));
  // Deadlines use Angola calendar days, independently of the visitor's timezone.
  const daysLeft=value=>Math.floor((new Date(value).getTime()+3600000)/86400000)-Math.floor((Date.now()+3600000)/86400000);
  const isActive=o=>(!o.status||o.status==='active')&&Number.isFinite(new Date(o.deadline).getTime())&&new Date(o.deadline).getTime()>Date.now();

  function latestSourceCheckedAt(){
    const times=opportunities
      .map(o=>new Date(o.source_checked_at||'').getTime())
      .filter(Number.isFinite);
    return times.length?new Date(Math.max(...times)):null;
  }

  function updateSyncUI(){
    const status=$('#syncStatus');
    const meta=$('#syncMeta');
    const button=$('#refreshRadar');
    const buttonLabel=$('#refreshRadarLabel');
    const liveLabel=$('#liveStateLabel');
    if(!status||!meta)return;

    const sourceAt=latestSourceCheckedAt();
    const sourceMeta=sourceAt?t('sourcesChecked')+' '+fmt(sourceAt)+' · '+clock(sourceAt):'';
    document.body.classList.toggle('op-live-unavailable',syncState==='fallback'||syncState==='unconfigured');
    document.body.classList.toggle('op-live-syncing',syncState==='syncing');

    if(syncState==='syncing'){
      status.textContent=t('syncing');
      meta.textContent=t('autoRefresh');
      if(liveLabel)liveLabel.textContent=t('liveUpdating');
    }else if(syncState==='live'){
      status.textContent=t('liveSynced')+(lastSyncAt?' · '+clock(lastSyncAt):'');
      meta.textContent=[t('autoRefresh'),sourceMeta].filter(Boolean).join(' · ');
      if(liveLabel)liveLabel.textContent=t('live');
    }else if(syncState==='unconfigured'){
      status.textContent=t('apiNotConfigured');
      meta.textContent=t('noLiveData');
      if(liveLabel)liveLabel.textContent=t('liveFallback');
    }else if(syncState==='fallback'){
      status.textContent=t('liveUnavailable');
      meta.textContent=[t('fallbackNote'),sourceMeta].filter(Boolean).join(' · ');
      if(liveLabel)liveLabel.textContent=t('liveFallback');
    }else{
      status.textContent=t('syncing');
      meta.textContent=t('autoRefresh');
      if(liveLabel)liveLabel.textContent=t('liveUpdating');
    }

    if(backendAutomation?.ok){
      const checked=backendAutomation.sources?.last_success_at;
      const automationLabel=backendAutomation.status==='operational'
        ?(lang==='pt'?'Automação ativa':'Automation active')
        :(lang==='pt'?'Automação a verificar':'Automation needs attention');
      const checkedLabel=checked?(lang==='pt'?'última verificação':'last check')+' '+clock(checked):'';
      const overdue=Number(backendAutomation.sources?.overdue_sources||0);
      const overdueLabel=overdue>0
        ?(lang==='pt'?overdue+' fontes com verificação em atraso':overdue+' sources overdue for checking'):'';
      const active=Number(backendAutomation.public_opportunities?.active_angola);
      const feedLabel=Number.isFinite(active)&&active===0
        ?(lang==='pt'?'sem oportunidades activas no feed':'no active opportunities in the feed'):'';
      meta.textContent=[meta.textContent,automationLabel,checkedLabel,overdueLabel,feedLabel].filter(Boolean).join(' · ');
    }

    if(button){
      button.disabled=refreshing;
      button.setAttribute('aria-busy',refreshing?'true':'false');
    }
    if(buttonLabel)buttonLabel.textContent=refreshing?t('refreshing'):t('refreshNow');
  }

  async function refreshAutomationStatus(){
    if(!window.SourceAOAPI?.isConfigured?.()||!window.SourceAOAPI?.automationStatus)return;
    try{
      backendAutomation=await window.SourceAOAPI.automationStatus();
    }catch{
      backendAutomation=null;
    }
    updateSyncUI();
  }

  async function refreshLiveData(){
    if(refreshing)return;
    refreshing=true;
    syncState='syncing';
    updateSyncUI();
    try{
      if(!window.SourceAOAPI?.isConfigured?.()){
        syncState='unconfigured';
        return;
      }
      const payload=await window.SourceAOAPI.opportunities();
      const live=Array.isArray(payload)?payload:(payload?.results||payload?.opportunities||[]);
      if(!Array.isArray(live))throw new Error('invalid_opportunity_payload');
      opportunities=live.filter(row=>inferredCountry(row)==='AO').map(row=>({...localById.get(row.id),...row}));
      lastSyncAt=new Date();
      syncState='live';
    }catch(error){
      syncState='fallback';
      if(!opportunities.length)opportunities=[...localById.values()].filter(row=>inferredCountry(row)==='AO');
      console.warn('[Source AO Radar] live refresh unavailable; keeping latest available data',error);
    }finally{
      refreshing=false;
      render();
      updateSyncUI();
    }
  }

  function inferredCountry(o){
    if(o.country_code)return o.country_code;
    const location=String(o.location||'').toLowerCase();
    if(location.includes('namibia'))return 'NA';
    if(location.includes('south africa'))return 'ZA';
    return 'AO';
  }

  function normalizeText(value=''){
    return String(value||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
  }

  function opportunityText(o){
    const tags=Array.isArray(o.fit_tags)?o.fit_tags.join(' '):'';
    return normalizeText([
      o.title,o.title_pt,o.scope_summary,o.scope_summary_pt,o.source_fit,o.source_fit_pt,
      o.sector,o.issuer,o.location,o.type,tags
    ].filter(Boolean).join(' '));
  }

  function areaTags(o){
    const text=opportunityText(o);
    const tags=new Set();
    if(/construc|obra|civil|edific|building|rehabilit|reabilit|renovat|remodel|infraestrut/.test(text))tags.add('construction');
    if(/facilit|manutenc|maintenance|limpeza|cleaning|higien|reparac|repair/.test(text))tags.add('facilities');
    if(/canaliz|plumbing|hidraul|hydraulic|abastecimento de agua|water supply|borehole|furo/.test(text))tags.add('plumbing');
    if(/electric|eletric|hvac|climatiz|ar condicionado|air condition/.test(text))tags.add('electrical-hvac');
    if(o.type==='supply-request'||/fornec|supply|aquisic|procurement|material|equipament|equipment|ferrament/.test(text))tags.add('supply');
    if(o.type==='subcontracting'||/subcontrat|subcontract/.test(text))tags.add('subcontracting');
    if(!tags.size&&['maintenance','small-contract'].includes(o.type))tags.add('facilities');
    return [...tags];
  }

  function matchesFilter(o){
    if(!isActive(o))return false;
    if(market!=='all'&&inferredCountry(o)!==market)return false;
    if(area!=='all'&&!areaTags(o).includes(area))return false;
    if(format!=='all'&&o.type!==format)return false;
    if(query){
      const terms=normalizeText(query).split(/\s+/).filter(Boolean);
      const haystack=opportunityText(o);
      if(!terms.every(term=>haystack.includes(term)))return false;
    }
    return true;
  }

  function marketLabel(o){
    const code=inferredCountry(o);
    const labels=lang==='pt'?{AO:'Angola',NA:'Namíbia',ZA:'África do Sul'}:{AO:'Angola',NA:'Namibia',ZA:'South Africa'};
    return labels[code]||code;
  }

  function typeLabel(type){
    const pt={rfq:'RFQ',tender:'Concurso','supply-request':'Fornecimento',maintenance:'Manutenção','small-contract':'Pequeno contrato',subcontracting:'Subcontratação'};
    const en={rfq:'RFQ',tender:'Tender','supply-request':'Supply',maintenance:'Maintenance','small-contract':'Small contract',subcontracting:'Subcontracting'};
    return (lang==='pt'?pt:en)[type]||type||'Opportunity';
  }

  function areaLabelValue(value){
    const pt={construction:'Construção',facilities:'Manutenção de instalações',plumbing:'Canalização / Hidráulica','electrical-hvac':'Elétrica / HVAC',supply:'Fornecimento',subcontracting:'Subcontratação'};
    const en={construction:'Construction',facilities:'Facilities',plumbing:'Plumbing / Hydraulic','electrical-hvac':'Electrical / HVAC',supply:'Supply',subcontracting:'Subcontracting'};
    return (lang==='pt'?pt:en)[value]||value;
  }

  function recommendedAction(o){
    const fit=Number(o.fit_score)||0;
    const days=daysLeft(o.deadline);
    if(fit>=80&&days>=0&&days<=14)return t('actionPrepare');
    if(o.type==='supply-request'||areaTags(o).includes('supply'))return t('actionSupply');
    if(['maintenance','small-contract','subcontracting'].includes(o.type))return t('actionPartner');
    if(fit>=60)return t('actionVerify');
    return t('actionMonitor');
  }

  function confidenceScore(o){
    let score=0;
    if(/^https:\/\//i.test(String(o.source_url||'')))score+=20;
    if(o.deadline)score+=20;
    if(o.reference)score+=15;
    if(o.issuer)score+=15;
    if(o.scope_summary||o.source_fit)score+=10;
    if(o.source_checked_at){
      const age=(Date.now()-new Date(o.source_checked_at).getTime())/86400000;
      score+=Number.isFinite(age)&&age<=7?20:Number.isFinite(age)&&age<=30?12:5;
    }
    return Math.min(100,score);
  }

  function priority(o){
    const fit=Number(o.fit_score)||0;
    const days=daysLeft(o.deadline);
    if(fit>=80&&days>=0&&days<=14)return {key:'priorityHigh',cls:'high'};
    if(fit>=65||days<=7)return {key:'priorityMedium',cls:'medium'};
    return {key:'priorityLow',cls:'low'};
  }

  function deadlineLabel(value){
    const days=Math.max(0,daysLeft(value));
    if(lang==='pt'){
      if(days===0)return 'Encerra hoje';
      if(days===1)return '1 dia restante';
      return days+' dias restantes';
    }
    if(days===0)return 'Closes today';
    if(days===1)return '1 day left';
    return days+' days left';
  }

  function mapHref(o){
    const query=[o.location,o.issuer].filter(Boolean).join(', ')||marketLabel(o);
    return 'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(query);
  }

  function requestHref(o){
    const tags=areaTags(o);
    const category=o.type==='supply-request'?'industrial-supply'
      :tags.includes('construction')?'construction'
      :tags.includes('facilities')?'cleaning-facilities'
      :tags.includes('supply')?'industrial-supply'
      :tags.includes('electrical-hvac')?'hvac-electrical'
      :tags.includes('subcontracting')?'services-contractors':'';
    const context=[
      o.reference?'Referência: '+o.reference:'',
      o.source_url?'Fonte pública: '+o.source_url:'',
      o.deadline?'Prazo indicado: '+fmt(o.deadline):''
    ].filter(Boolean).join(' | ');
    const params=new URLSearchParams({
      request:(o.title||'').slice(0,200),
      location:(o.location||'Angola').slice(0,100),
      specification:context.slice(0,600)
    });
    if(category)params.set('category',category);
    const preview=Boolean(document.querySelector('[data-radar-preview]'));
    if(preview){
      const path=lang==='en'?'/en/source-ao/smart-rfq/':'/source-ao/smart-rfq/';
      return path+'?'+params.toString();
    }
    params.set('ref',o.reference||'');
    return 'index.html?'+params.toString()+'#request';
  }

  function updateStats(){
    const isLive=syncState==='live';
    const active=isLive?opportunities.filter(isActive):[];
    $('#activeCount').textContent=isLive?active.length:'—';
    $('#highFitCount').textContent=isLive?active.filter(o=>(Number(o.fit_score)||0)>=80).length:'—';
    $('#urgentCount').textContent=isLive?active.filter(o=>{const d=daysLeft(o.deadline);return d>=0&&d<=5;}).length:'—';
    $('#marketCount').textContent='AO';

    if(!isLive){
      $('#statActiveNote').textContent=t('statPendingFeed');
      $('#highFitLabel').textContent=t('statPendingCompatibility');
      $('#highFitNote').textContent=t('statPendingCalculation');
      $('#urgentLabel').textContent=t('statPendingDeadline');
      $('#urgentNote').textContent=t('statPendingCalculation');
      return;
    }

    $('#statActiveNote').textContent=t('statActiveNote');
    $('#highFitLabel').textContent=t('statHighFit');
    $('#highFitNote').textContent=t('statHighFitNote');
    $('#urgentLabel').textContent=t('statUrgent');
    $('#urgentNote').textContent=t('statUrgentNote');
  }

  function applyLanguage(){
    document.documentElement.lang=lang==='pt'?'pt-AO':'en';
    $$('[data-i18n]').forEach(node=>{
      const value=copy[lang][node.dataset.i18n];
      if(!value)return;
      if(node.tagName==='H1')node.innerHTML=value.replace('\n','<br>');
      else node.textContent=value;
    });
    $$('[data-i18n-placeholder]').forEach(node=>{
      const value=copy[lang][node.dataset.i18nPlaceholder];
      if(value)node.setAttribute('placeholder',value);
    });
    $('#langToggle').textContent=lang==='pt'?'EN':'PT';
    $('#langToggle').setAttribute('aria-label',lang==='pt'?'EN — Mudar para inglês':'PT — Switch to Portuguese');
    const home=lang==='en'?'/en/source-ao/':'/source-ao/';
    const rfq=lang==='en'?'/en/source-ao/smart-rfq/':'/source-ao/smart-rfq/';
    const partners=lang==='en'?'/en/source-ao/partners/':'/source-ao/parceiros/';
    ['#radarHomeLink','#radarBrandLink','#radarBackLink','#radarFooterHomeLink'].forEach(id=>{const node=$(id);if(node)node.href=home;});
    const rfqLink=$('#radarRfqLink');if(rfqLink)rfqLink.href=rfq;
    const partnerLink=$('#radarPartnerLink');if(partnerLink)partnerLink.href=partners;
    render();
    updateSyncUI();
  }

  function render(){
    const list=$('#opList');
    const visible=opportunities.filter(matchesFilter).sort((a,b)=>{
      const pA=priority(a).cls==='high'?0:priority(a).cls==='medium'?1:2;
      const pB=priority(b).cls==='high'?0:priority(b).cls==='medium'?1:2;
      return pA-pB||new Date(a.deadline)-new Date(b.deadline);
    });
    updateStats();
    $('#visibleCount').textContent=lang==='pt'?visible.length+' visíveis':visible.length+' visible';
    list.innerHTML='';

    if(!visible.length){
      const p=document.createElement('p');p.className='op-loading';p.textContent=t('empty');list.appendChild(p);return;
    }

    visible.forEach(o=>{
      const fitScore=Math.max(0,Math.min(100,Number(o.fit_score)||0));
      const confidence=confidenceScore(o);
      const p=priority(o);
      const card=document.createElement('article');card.className='op-card';

      const scoreCol=document.createElement('div');scoreCol.className='op-score-column';
      const score=document.createElement('div');score.className='op-score';
      const scoreNum=document.createElement('strong');scoreNum.textContent=fitScore||'—';
      const scoreLabel=document.createElement('small');scoreLabel.textContent=t('fit')+' / 100';
      score.append(scoreNum,scoreLabel);
      const conf=document.createElement('div');conf.className='op-confidence';conf.textContent=t('confidence')+' '+confidence;
      scoreCol.append(score,conf);

      const main=document.createElement('div');
      const kicker=document.createElement('div');kicker.className='op-kicker';
      const dot=document.createElement('i');
      const kickerText=document.createElement('span');kickerText.textContent=marketLabel(o)+' · '+typeLabel(o.type)+(o.reference?' · '+o.reference:'');
      kicker.append(dot,kickerText);
      const title=document.createElement('h3');title.textContent=lang==='pt'?(o.title_pt||o.title):o.title;
      const areaRow=document.createElement('div');areaRow.className='op-area-row';
      areaTags(o).slice(0,3).forEach(value=>{const s=document.createElement('span');s.textContent=areaLabelValue(value);areaRow.appendChild(s);});
      const meta=document.createElement('div');meta.className='op-meta';
      [o.issuer,o.location,o.currency_code,o.sector].filter(Boolean).forEach(v=>{const s=document.createElement('span');s.textContent=v;meta.appendChild(s);});
      const fitText=lang==='pt'?(o.source_fit_pt||o.scope_summary_pt||o.source_fit||o.scope_summary||''):(o.source_fit||o.scope_summary||'');
      const fit=document.createElement('p');fit.className='op-fit op-fit-desktop';fit.textContent=fitText;
      const fitDetails=document.createElement('details');fitDetails.className='op-fit-mobile';
      const fitSummary=document.createElement('summary');fitSummary.textContent=t('details');
      const fitMobile=document.createElement('p');fitMobile.className='op-fit';fitMobile.textContent=fitText;
      fitDetails.append(fitSummary,fitMobile);

      const signals=document.createElement('div');signals.className='op-signal-row';
      if(o.reference){const s=document.createElement('span');s.className='op-signal good';s.textContent=t('signalRef');signals.appendChild(s);}
      if(o.deadline){const s=document.createElement('span');s.className='op-signal good';s.textContent=t('signalDeadline');signals.appendChild(s);}
      if(o.source_checked_at){
        const age=(Date.now()-new Date(o.source_checked_at).getTime())/86400000;
        const s=document.createElement('span');s.className='op-signal '+(age<=7?'good':'warn');s.textContent=t(age<=7?'signalFresh':'signalAged');signals.appendChild(s);
      }
      main.append(kicker,title);
      if(areaRow.childElementCount)main.append(areaRow);
      main.append(meta);
      if(fitText)main.append(fit,fitDetails);
      main.append(signals);

      const side=document.createElement('div');side.className='op-side';
      const priorityEl=document.createElement('span');priorityEl.className='op-priority '+p.cls;priorityEl.textContent=t(p.key);
      const next=document.createElement('div');next.className='op-next-action';
      const nextLabel=document.createElement('small');nextLabel.textContent=t('nextAction');
      const nextValue=document.createElement('strong');nextValue.textContent=recommendedAction(o);
      next.append(nextLabel,nextValue);
      const deadline=document.createElement('div');deadline.className='op-deadline';deadline.textContent=t('deadline');
      const strong=document.createElement('strong');strong.textContent=fmt(o.deadline);deadline.appendChild(strong);
      const remaining=document.createElement('small');remaining.className='op-remaining';remaining.textContent=deadlineLabel(o.deadline);deadline.appendChild(remaining);
      const actions=document.createElement('div');actions.className='op-actions';
      const analyse=document.createElement('a');analyse.className='btn btn-primary btn-small op-analyse';analyse.href=requestHref(o);analyse.textContent=t('analyse');
      const source=document.createElement('a');source.className='op-source';source.href=o.source_url;source.target='_blank';source.rel='noopener noreferrer';source.textContent=t('openSource');
      const map=document.createElement('a');map.className='op-map';map.href=mapHref(o);map.target='_blank';map.rel='noopener noreferrer';map.textContent=t('map');
      actions.append(analyse,source,map);
      side.append(priorityEl,next,deadline,actions);

      card.append(scoreCol,main,side);
      list.appendChild(card);
    });
  }

  document.addEventListener('DOMContentLoaded',()=>{
    // Bind controls synchronously: the live feed may take time to initialise.
    // A missing optional market filter must never prevent the PT/EN control.
    $$('[data-market]').forEach(btn=>btn.addEventListener('click',()=>{
      market=btn.dataset.market;
      $$('[data-market]').forEach(b=>b.classList.toggle('active',b===btn));
      render();
    }));
    $$('[data-area]').forEach(btn=>btn.addEventListener('click',()=>{
      area=btn.dataset.area;
      $$('[data-area]').forEach(b=>b.classList.toggle('active',b===btn));
      render();
    }));
    $$('[data-format]').forEach(btn=>btn.addEventListener('click',()=>{
      format=btn.dataset.format;
      $$('[data-format]').forEach(b=>b.classList.toggle('active',b===btn));
      render();
    }));
    $('#opportunitySearch')?.addEventListener('input',event=>{
      query=event.target.value.trim();
      render();
    });
    $('#langToggle')?.addEventListener('click',()=>{
      lang=lang==='pt'?'en':'pt';
      applyLanguage();
    });
    $('#refreshRadar')?.addEventListener('click',()=>refreshLiveData());

    setInterval(()=>{
      if(document.visibilityState==='visible'){
        refreshLiveData();
        refreshAutomationStatus();
      }
    },AUTO_REFRESH_MS);

    document.addEventListener('visibilitychange',()=>{
      if(document.visibilityState!=='visible')return;
      if(!lastSyncAt||Date.now()-lastSyncAt.getTime()>=AUTO_REFRESH_MS){
        refreshLiveData();
        refreshAutomationStatus();
      }
    });

    syncState='syncing';
    applyLanguage();
    render();
    updateSyncUI();

    (async()=>{
      await window.SourceAOData?.init();
      const local=window.SourceAOData?.activeOpportunities?.()||[];
      localById=new Map(local.map(row=>[row.id,row]));
      opportunities=local.filter(row=>inferredCountry(row)==='AO');
      render();
      await refreshLiveData();
      await refreshAutomationStatus();
    })().catch(error=>{
      console.warn('[Source AO Radar] initialisation failed',error);
      syncState='fallback';
      render();
      updateSyncUI();
    });
  });
})();