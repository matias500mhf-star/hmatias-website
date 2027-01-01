/* HMATIAS website lead capture: opt-in via healthy backend capability.
 * Existing WhatsApp + manual email actions remain available when disabled.
 */
(()=>{
  'use strict';
  const hostname=location.hostname.toLowerCase();
  const officialHosts=['comercialhmatiasps.com','www.comercialhmatiasps.com'];
  const isOfficial=officialHosts.includes(hostname)&&!document.body?.classList.contains('site-preview');
  const runtime=window.HMATIAS_WEBSITE_LEADS_RUNTIME||{};
  const stagingPreviewHosts=new Set([
    'hmatias-pr327-validation.onrender.com',
    'pr-327.hmatias-pr316-preview.pages.dev'
  ]);
  let stagingBase='';
  try{
    const candidate=new URL(String(runtime.apiBase||''));
    const candidateHost=candidate.hostname.toLowerCase();
    const approvedPreviewApi =
      candidateHost === 'source-ao-api-staging.matias500-mhf.workers.dev' &&
      !candidate.port && candidate.pathname === '/' && !candidate.search && !candidate.hash &&
      !candidate.username && !candidate.password;
    if(runtime.environment==='staging'&&
       location.protocol==='https:'&&
       stagingPreviewHosts.has(hostname)&&
       document.body?.classList.contains('site-preview')&&
       candidate.protocol==='https:'&&
       approvedPreviewApi){
      stagingBase=candidate.origin;
    }
  }catch{}
  // Preview intake is limited to the dedicated PR preview host and approved HTTPS API.
  // Institutional production traffic continues to use the production Worker.
  if(location.protocol!=='https:'||(!isOfficial&&!stagingBase))return;
  const base=stagingBase||'https://source-ao-api.matias500-mhf.workers.dev';
  const endpoint=base+'/api/website-leads';
  const en=(document.documentElement.lang||'').toLowerCase().startsWith('en');
  if(document.documentElement.dataset.hmatiasLeadsEndpoint)return; // legacy integration is separately gated
  const configs=[
    {id:'contactForm',kind:'contact',name:'nome',company:'empresa',phone:'telefone',
      email:'email',service:'servico',location:'location',details:'mensagem'},
    {id:'businessContactForm',kind:'business',name:'client_name',phone:'contact',
      email:'email',service:'service_type',details:'details',location:'location'},
    {id:'bookingRequestForm',kind:'appointment',name:'client_name',phone:'contact',
      email:'email',service:'service_type',details:'notes',location:'location',
      date:'preferred_date',channel:'meeting_mode',window:'time_window'},
    {id:'cleanQuoteForm',kind:'clean',name:'name',phone:'phone',location:'location'},
    {id:'supplyRequestForm',kind:'supply',name:'client_name',phone:'phone',email:'email',location:'location'},
  ];
  const text=(pt,english)=>en?english:pt;
  // Campaign information is read only when the visitor submits a lead form.
  // No persistent tracking, ad click IDs, full URLs or search terms.
  function campaignAttribution(){
    const params=new URLSearchParams(window.location.search);
    const code=(key,max)=>{
      const value=String(params.get(key)||'').trim().toLowerCase();
      return value.length<=max&&/^[a-z0-9][a-z0-9_.-]*$/.test(value)?value:'';
    };
    const path=window.location.pathname||'/';
    const landing_path=new RegExp('^/(?:[a-z0-9-]+[.]html|source-ao/(?:index[.]html|rfq[.]html|opportunity-radar[.]html)?)?$').test(path)?path:'';
    let referrer_host='';
    try{
      const host=new URL(document.referrer).hostname.toLowerCase();
      if(host!=='comercialhmatiasps.com'&&host!=='www.comercialhmatiasps.com'&&
        host.length<=100&&/^[a-z0-9][a-z0-9_.-]*$/.test(host))referrer_host=host;
    }catch{}
    return {source:code('utm_source',60),medium:code('utm_medium',60),
      campaign:code('utm_campaign',80),landing_path,referrer_host};
  }
  function detail(config,fd){
    const get=key=>String(fd.get(key)||'').trim();
    const baseDetails=get(config.details);
    if(config.kind==='contact'&&get('supply_item')){
      const alternative=get('supply_alternative');
      const alternativeLabel=alternative==='yes'?text('Sim','Yes'):
        alternative==='no'?text('Não — exige referência exacta','No — exact reference required'):
        alternative==='approval'?text('Sujeito a aprovação técnica','Subject to technical approval'):'';
      const unitLabels={
        unit:text('unidade','unit'),set:text('conjunto','set'),box:text('caixa','box'),
        metre:text('metro','metre'),m2:'m²',kg:'kg',tonne:text('tonelada','tonne'),
        litre:text('litro','litre'),roll:text('rolo','roll'),pack:text('embalagem','pack'),
        other:text('outra','other')
      };
      const supplyUnit=unitLabels[get('supply_unit')]||get('supply_unit');
      return [
        baseDetails,
        text('DADOS DO FORNECIMENTO','SUPPLY DETAILS'),
        text('Produto / material / equipamento: ','Product / material / equipment: ')+get('supply_item'),
        get('supply_reference')&&text('Fabricante / referência: ','Manufacturer / reference: ')+get('supply_reference'),
        get('supply_quantity')&&text('Quantidade: ','Quantity: ')+[get('supply_quantity'),supplyUnit].filter(Boolean).join(' '),
        get('supply_target_date')&&text('Prazo pretendido para entrega: ','Required delivery date: ')+get('supply_target_date'),
        alternativeLabel&&text('Alternativa equivalente: ','Equivalent alternative: ')+alternativeLabel,
        get('supply_specification')&&text('Especificações técnicas / norma: ','Technical specifications / standard: ')+get('supply_specification')
      ].filter(Boolean).join('\n').slice(0,2400);
    }
    if(config.kind==='supply'){
      const keys=Array.from(fd.keys());
      const indices=[...new Set(keys.map(key=>key.match(/^item_(\d+)$/)?.[1]).filter(Boolean))].slice(0,10);
      const items=indices.map(index=>({
        item:get('item_'+index).slice(0,180),
        spec:get('spec_'+index).slice(0,220),
        qty:get('qty_'+index).slice(0,80)
      })).filter(item=>item.item&&item.qty);
      const lines=[
        text('PEDIDO DE FORNECIMENTO / SOURCING','SUPPLY / SOURCING REQUEST'),
        get('target_date')&&text('Prazo pretendido: ','Target date: ')+get('target_date').slice(0,100),
        ...items.map((item,index)=>[
          (index+1)+'. '+item.item,
          (item.spec?text('Referência / especificação: ','Reference / specification: ')+item.spec:''),
          text('Quantidade / unidade: ','Quantity / unit: ')+item.qty
        ].filter(Boolean).join('\n')),
        get('notes')&&text('Logística / observações: ','Logistics / notes: ')+get('notes').slice(0,1200)
      ].filter(Boolean);
      return lines.join('\n\n').slice(0,2400);
    }
    if(config.kind==='clean'){
      let items=[];
      try{
        const raw=JSON.parse(sessionStorage.getItem('hmatiasCleanQuoteCartV1')||'[]');
        if(Array.isArray(raw))items=raw.slice(0,20).map(item=>
          [String(item.name||'').slice(0,130),String(item.format||'').slice(0,70),
           String(item.quantity||'').slice(0,20)].filter(Boolean).join(' · '));
      }catch{}
      return [
        'HMATIAS Clean — '+get('requestType'),
        'Tipo de cliente: '+get('clientType'),
        'Produtos: '+(items.length?items.join('; '):get('product')+' · Qtd: '+get('quantity')),
        'Local: '+get('location'),'Observações: '+get('note')
      ].join('\n').slice(0,2400);
    }
    if(config.kind!=='appointment')return baseDetails;
    return [
      text('Pedido de atendimento.','Appointment request.'),
      get(config.date)&&text('Data preferida: ','Preferred date: ')+get(config.date),
      get(config.window)&&text('Período: ','Time window: ')+get(config.window),
      get(config.channel)&&text('Modalidade: ','Meeting format: ')+get(config.channel),
      baseDetails
    ].filter(Boolean).join('\n').slice(0,2400);
  }
  function notice(form){
    let p=form.querySelector('[data-hmatias-website-lead-status]');
    if(!p){
      p=document.createElement('p');
      p.dataset.hmatiasWebsiteLeadStatus='true';
      p.setAttribute('role','status');
      p.setAttribute('aria-live','polite');
      p.style.gridColumn='1 / -1';
      p.style.margin='10px 0';
      p.style.fontSize='.9rem';
      form.appendChild(p);
    }
    return p;
  }
  let turnstilePromise;
  function turnstileApi(){
    if(window.turnstile)return Promise.resolve(window.turnstile);
    if(!turnstilePromise)turnstilePromise=new Promise((resolve,reject)=>{
      const script=document.createElement('script');
      script.src='https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
      script.async=true;
      script.onload=()=>window.turnstile?resolve(window.turnstile):reject(Error('turnstile_unavailable'));
      script.onerror=()=>reject(Error('turnstile_unavailable'));
      document.head.appendChild(script);
    });
    return turnstilePromise;
  }
  function setup(form,config,{turnstileRequired=true,siteKey='',turnstile=null}={}){
    if(form.dataset.hmatiasWebsiteIntake)return;
    // A late capability response must preserve a manual request already prepared.
    if(form.querySelector('[data-hmatias-send-actions],[data-hmatias-clean-handoff]'))return;
    form.dataset.hmatiasWebsiteIntake='true';
    let submit=form.querySelector('button[type="submit"]');
    if(!submit)return;
    submit.textContent=text('Registar pedido na HMATIAS','Register request with HMATIAS');
    const parent=submit.closest('.form-actions,.booking-actions')||submit.parentElement;
    const existingConsent=form.querySelector('input[name="privacy_consent"]');
    let input=existingConsent;
    if(!input){
    const consent=document.createElement('label');
    consent.className='hmatias-lead-consent';
    consent.style.display='flex';
    consent.style.gap='10px';
    consent.style.alignItems='flex-start';
    consent.style.gridColumn='1 / -1';
    consent.style.fontSize='.86rem';
    consent.style.lineHeight='1.5';
    consent.style.margin='12px 0';
    input=document.createElement('input');
    input.type='checkbox';input.required=true;input.name='website_lead_consent';
    input.style.marginTop='4px';
    const wording=document.createElement('span');
    wording.append(document.createTextNode(text(
      'Autorizo a HMATIAS a registar este pedido e a contactar-me, conforme a ',
      'I authorise HMATIAS to register this request and contact me as described in the '
    )));
    const policy=document.createElement('a');
    policy.href=en?'privacy.html':'privacidade.html';
    policy.textContent=text('Política de Privacidade','Privacy Policy');
    wording.append(policy,document.createTextNode(' *'));
    consent.append(input,wording);
    parent.insertAdjacentElement('beforebegin',consent);
    }
    const status=notice(form);
    let challengeToken='';
    let widget=null;
    if(turnstileRequired){
      const verification=document.createElement('div');
      verification.className='hmatias-turnstile';
      verification.style.gridColumn='1 / -1';
      verification.style.margin='10px 0';
      parent.insertAdjacentElement('beforebegin',verification);
      widget=turnstile.render(verification,{
        sitekey:siteKey,
        callback:value=>{challengeToken=value;},
        'expired-callback':()=>{challengeToken='';},
        'error-callback':()=>{challengeToken='';}
      });
    }
    let nonce=crypto.randomUUID();
    const submitRequest=async event=>{
      event.preventDefault();
      event.stopImmediatePropagation();
      if(!form.reportValidity()||!input.checked){
        status.textContent=text('Preencha os campos obrigatórios e aceite a política de privacidade.','Complete the required fields and accept the privacy policy.');
        return;
      }
      if(turnstileRequired&&!challengeToken){
        status.textContent=text('Conclua a verificação de segurança antes de enviar.','Complete the security check before submitting.');
        return;
      }
      const fd=new FormData(form);
      const get=key=>key?String(fd.get(key)||'').trim():'';
      const payload={
        kind:config.kind,nonce,consent:input.checked,website:'',turnstileToken:challengeToken,
        attribution:campaignAttribution(),
        name:get(config.name),company:get(config.company),phone:get(config.phone),
        email:get(config.email),service:config.kind==='clean'?'HMATIAS Clean':config.kind==='supply'?'HMATIAS Supply':
          get(config.service)||text('Contacto comercial','Business enquiry'),
        location:get(config.location),
        details:detail(config,fd)
      };
      if(config.kind==='appointment')payload.preferred_date=get(config.date);
      submit.disabled=true;
      status.textContent=text('A registar o seu pedido…','Registering your request…');
      try{
        const abort=new AbortController();
        const timer=setTimeout(()=>abort.abort(),12000);
        let response;
        try{response=await fetch(endpoint,{
          method:'POST',headers:{'content-type':'application/json'},
          body:JSON.stringify(payload),cache:'no-store',signal:abort.signal
        });}finally{clearTimeout(timer);}
        const result=await response.json().catch(()=>null);
        if(!response.ok||result?.saved!==true||!/^HM-\d{8}-[A-Z0-9]{8}$/.test(result.reference||''))
          throw Error('save_not_confirmed');
        status.textContent=text(
          'Pedido registado na HMATIAS. Referência: '+result.reference+
          '. A equipa irá analisar o pedido. A notificação por e-mail pode ainda estar pendente.',
          'Request securely registered. Reference: '+result.reference+
          '. Our team will review it. Internal email notification may still be pending.'
        );
        nonce=crypto.randomUUID();
        // Consent-gated GA4 tracking receives no contact details or lead references.
        const leadTypes={contact:'general_quote',business:'business_services_request',
          appointment:'appointment_request',clean:'clean_quote_request',supply:'supply_quote_request'};
        const confirmedLeadType=leadTypes[config.kind]||'general_quote';
        window.hmatiasAnalytics?.confirmLead?.(confirmedLeadType,'website');
        window.dispatchEvent(new CustomEvent('hmatias:lead-confirmed',{
          detail:{leadType:confirmedLeadType,method:'website'}
        }));
      }catch{
        status.textContent=text(
          'Não foi possível confirmar o registo. Envie o pedido manualmente pelo WhatsApp ou por e-mail abaixo.',
          'Registration could not be confirmed. Send the request manually via WhatsApp or email below.'
        );
        const fd=new FormData(form),get=key=>key?String(fd.get(key)||'').trim():'';
        const body=['HMATIAS · '+config.kind,get(config.name),
          get(config.service),get(config.location),detail(config,fd),
          'Telefone: '+get(config.phone),'Email: '+get(config.email)].filter(Boolean).join('\n');
        let fallback=status.parentElement.querySelector('[data-website-lead-fallback]');
        if(!fallback){
          fallback=document.createElement('div');
          fallback.dataset.websiteLeadFallback='true';
          fallback.style.cssText='display:flex;gap:10px;flex-wrap:wrap;margin:10px 0';
          for(const [kind,label] of [['wa',text('Enviar pelo WhatsApp','Send on WhatsApp')],
                                     ['mail',text('Enviar por e-mail','Send by email')]]){
            const a=document.createElement('a');a.className='btn btn-outline';
            a.dataset.channel=kind;a.textContent=label;
            if(kind==='wa'){a.target='_blank';a.rel='noopener noreferrer';}
            fallback.appendChild(a);
          }
          status.insertAdjacentElement('afterend',fallback);
        }
        fallback.querySelector('[data-channel="wa"]').href='https://wa.me/244948806673?text='+encodeURIComponent(body.slice(0,3400));
        const selectedService=get(config.service).toLowerCase();
        const supplyRequest=config.kind==='supply'||config.kind==='rfq'||
          /aquisição|fornecimento|supply|procurement/.test(selectedService);
        const contactPanel=form.closest('[data-hm-contact-panel]');
        const supplyInbox=contactPanel?.dataset.supplyEmail||'info@comercialhmatiasps.com';
        const generalInbox=contactPanel?.dataset.email||'geral@comercialhmatiasps.com';
        const recipient=supplyRequest?supplyInbox:generalInbox;
        fallback.querySelector('[data-channel="mail"]').href='mailto:'+recipient+'?subject='+encodeURIComponent('Pedido HMATIAS')+'&body='+encodeURIComponent(body.slice(0,3400));
      }finally{
        challengeToken='';
        if(turnstileRequired)try{turnstile.reset(widget);}catch{}
        submit.disabled=false;
      }
    };
    form.addEventListener('submit',submitRequest,true);
  }
  async function boot(){
    const available=configs.map(x=>({config:x,form:document.getElementById(x.id)}))
      .filter(x=>Boolean(x.form));
    if(!available.length)return;
    try{
      const allowedPreviewEnvironments=['staging','dev','development'];
      const healthResponse=await fetch(base+'/ready',{
        headers:{accept:'application/json'},cache:'no-store',signal:AbortSignal.timeout(6500)
      });
      const health=await healthResponse.json().catch(()=>null);
      const healthEnvironment=String(health?.environment||'').toLowerCase();
      const environmentMismatch=healthEnvironment&&(
        stagingBase
          ? !allowedPreviewEnvironments.includes(healthEnvironment)
          : healthEnvironment!=='production'
      );
      if(!healthResponse.ok||health?.ready!==true||environmentMismatch)return;
      const response=await fetch(endpoint+'/config',{headers:{accept:'application/json'},cache:'no-store',signal:AbortSignal.timeout(6500)});
      if(!response.ok)return;
      const data=await response.json();
      if(data?.enabled!==true)return;
      const turnstileRequired=data.turnstileRequired!==false;
      const siteKey=typeof data.turnstileSiteKey==='string'?data.turnstileSiteKey:'';
      let verifier=null;
      if(turnstileRequired){
        if(!/^[0-9A-Za-z_-]{8,180}$/.test(siteKey))return;
        try{verifier=await turnstileApi();}catch{return;}
      }
      for(const item of available)setup(item.form,item.config,{
        turnstileRequired,siteKey,turnstile:verifier
      });
    }catch{
      // The original WhatsApp/email flows are unaffected when the API is unavailable.
    }
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});
  else boot();
})();
