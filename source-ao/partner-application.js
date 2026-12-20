(()=>{
  'use strict';
  const form=document.getElementById('partnerForm');
  const status=document.getElementById('formStatus');
  const button=document.getElementById('submitPartner');
  const securityStatus=document.getElementById('partnerSecurityStatus');
  const securityContainer=document.getElementById('partnerTurnstile');
  if(!form||!status||!button)return;

  const english=document.documentElement.lang==='en';
  const copy={
    pt:{
      capabilities:'Selecione pelo menos uma capacidade comercial.',
      contact:'Indique um email ou WhatsApp para contacto.',
      offline:'O serviço de candidatura está temporariamente indisponível. Contacte geral@comercialhmatiasps.com para apresentar a sua empresa.',
      submitting:'A submeter candidatura…',
      duplicate:'Esta candidatura já se encontra registada.',
      registered:'Candidatura registada na plataforma.',
      followup:'A avaliação e a confirmação de contacto dependem de acompanhamento pela equipa comercial. O registo não representa aprovação da parceria.',
      failed:'Não foi possível submeter a candidatura. Tente novamente mais tarde ou contacte a HMATIAS.',
      reference:'Referência'
    },
    en:{
      capabilities:'Select at least one business capability.',
      contact:'Provide an email address or WhatsApp number.',
      offline:'The application service is temporarily unavailable. Contact geral@comercialhmatiasps.com to introduce your company.',
      submitting:'Submitting application…',
      duplicate:'This application is already registered.',
      registered:'Application registered on the platform.',
      followup:'Assessment and contact confirmation require follow-up by the commercial team. Registration is not partnership approval.',
      failed:'The application could not be submitted. Please try again later or contact HMATIAS.',
      reference:'Reference'
    }
  }[english?'en':'pt'];

  const values=()=>[...document.querySelectorAll('#capabilities input:checked')].map(x=>x.value);
  const apiBase=()=>String(window.SOURCE_AO_RUNTIME?.apiBase||'').replace(/\/$/,'');
  const message=(text,type='')=>{status.textContent=text;status.className='status '+type};
  const track=(eventName,parameters={})=>window.hmatiasAnalytics?.track?.(eventName,parameters);
  let serviceReady=false;
  let challengeToken='';
  let turnstileWidget=null;
  let turnstilePromise=null;
  const securityMessage=(pt,en=pt)=>{if(securityStatus)securityStatus.textContent=english?en:pt;};
  const syncButton=()=>{button.disabled=!(serviceReady&&challengeToken);};
  function loadTurnstile(){
    if(window.turnstile)return Promise.resolve(window.turnstile);
    if(!turnstilePromise)turnstilePromise=new Promise((resolve,reject)=>{
      const script=document.createElement('script');
      script.src='https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
      script.async=true;
      script.onload=()=>window.turnstile?resolve(window.turnstile):reject(new Error('turnstile_unavailable'));
      script.onerror=()=>reject(new Error('turnstile_unavailable'));
      document.head.appendChild(script);
    });
    return turnstilePromise;
  }

  async function verifyService(){
    button.disabled=true;
    const base=apiBase();
    if(!base){message(copy.offline,'error');return}
    message(english?'Checking application service availability…':'A verificar a disponibilidade do serviço…');
    try{
      const res=await fetch(base+'/ready',{
        method:'GET',
        headers:{'accept':'application/json'},
        cache:'no-store'
      });
      const health=await res.json().catch(()=>null);
      const expectedEnvironment=window.SOURCE_AO_RUNTIME?.environment;
      if(!res.ok||health?.ok!==true||health?.ready!==true||
        (expectedEnvironment&&health?.environment&&health.environment!==expectedEnvironment)){
        throw new Error('service_not_ready');
      }
      const configResponse=await fetch(base+'/api/public-intake/config',{
        headers:{'accept':'application/json'},cache:'no-store',signal:AbortSignal.timeout(6500)
      });
      const config=await configResponse.json().catch(()=>null);
      if(!configResponse.ok||config?.enabled!==true||typeof config.turnstileSiteKey!=='string'||
        !/^[0-9A-Za-z_-]{8,180}$/.test(config.turnstileSiteKey))throw new Error('secure_intake_unavailable');
      if(!securityContainer)throw new Error('security_widget_missing');
      const turnstile=await loadTurnstile();
      serviceReady=true;
      turnstileWidget=turnstile.render(securityContainer,{
        sitekey:config.turnstileSiteKey,
        callback:value=>{
          challengeToken=String(value||'');
          securityMessage('Verificação concluída. Pode submeter a candidatura.','Security check complete. You can submit the application.');
          syncButton();
        },
        'expired-callback':()=>{
          challengeToken='';
          securityMessage('A verificação expirou. Conclua-a novamente.','The security check expired. Please complete it again.');
          syncButton();
        },
        'error-callback':()=>{
          challengeToken='';
          securityMessage('Não foi possível concluir a verificação. Tente novamente.','The security check could not be completed. Please try again.');
          syncButton();
        }
      });
      securityMessage('Conclua a verificação de segurança para activar a submissão.','Complete the security check to enable submission.');
      syncButton();
      message('');
    }catch{
      serviceReady=false;
      challengeToken='';
      syncButton();
      securityMessage('A verificação segura está indisponível. A candidatura online não está activa.','Secure verification is unavailable. Online applications are disabled.');
      message(copy.offline,'error');
    }
  }

  void verifyService();

  form.addEventListener('submit',async event=>{
    event.preventDefault();
    if(!serviceReady){message(copy.offline,'error');return}
    if(!challengeToken){securityMessage('Conclua a verificação de segurança antes de submeter.','Complete the security check before submitting.');return}
    const capabilities=values();
    if(!capabilities.length){message(copy.capabilities,'error');return}
    const data=new FormData(form);
    if(!String(data.get('email')||'').trim()&&!String(data.get('whatsapp')||'').trim()){
      message(copy.contact,'error');return;
    }
    if(!apiBase()){message(copy.offline,'error');return}
    const consent=document.getElementById('confirmAccuracy')?.checked===true;
    if(!consent){message(english?'Privacy consent is required.':'É necessário aceitar a Política de Privacidade.','error');return}

    const payload={
      company_name:data.get('company_name'),
      registration_number:data.get('registration_number'),
      partner_type:data.get('partner_type'),
      country_code:data.get('country_code'),
      locality:data.get('locality'),
      website:data.get('website'),
      contact_name:data.get('contact_name'),
      contact_role:data.get('contact_role'),
      email:data.get('email'),
      whatsapp:data.get('whatsapp'),
      portfolio_url:data.get('portfolio_url'),
      note:data.get('note'),
      website_url:data.get('website_url'),
      turnstileToken:challengeToken,
      privacy_consent:consent,
      capabilities,
      sectors:[]
    };
    button.disabled=true;
    message(copy.submitting);
    try{
      const res=await fetch(apiBase()+'/api/partner-applications',{
        method:'POST',
        headers:{'content-type':'application/json','accept':'application/json'},
        body:JSON.stringify(payload),
        cache:'no-store'
      });
      const body=await res.json().catch(()=>({}));
      if(res.status===503){serviceReady=false;throw new Error(copy.offline)}
      if(!res.ok){
        const error=new Error(body?.error?.message||copy.failed);
        error.code=body?.error?.code||'submission_failed';
        throw error;
      }
      if(body?.ok!==true||!body.reference)throw new Error(copy.failed);
      const ref=body.reference;
      const prefix=body.duplicate?copy.duplicate:copy.registered;
      message(prefix+' '+copy.reference+': '+ref+'. '+copy.followup,'ok');
      track(body.duplicate?'partner_application_duplicate':'partner_application_registered',{
        partner_type:String(data.get('partner_type')||'unknown'),
        country_code:String(data.get('country_code')||'unknown'),
        capability_count:capabilities.length
      });
      if(!body.duplicate)window.hmatiasAnalytics?.confirmLead?.('partner_application','website');
      if(!body.duplicate)form.reset();
    }catch(error){
      const validation={
        registration_required:english?'Company registration number is required.':'O NIF ou registo comercial é obrigatório.',
        contact_required:copy.contact,
        capabilities_required:copy.capabilities,
        privacy_consent_required:english?'Privacy consent is required.':'É necessário aceitar a Política de Privacidade.',
        email_invalid:english?'Enter a valid email address.':'Indique um email válido.',
        privacy_key_unavailable:english?'Secure application intake is temporarily unavailable.':'O registo seguro de candidaturas está temporariamente indisponível.',
        turnstile_verification_failed:english?'Complete the security check again before submitting.':'Conclua novamente a verificação de segurança antes de submeter.',
        origin_not_allowed:english?'This submission origin is not authorised.':'A origem desta submissão não está autorizada.',
      company_required:english?'Legal company name is required.':'O nome legal da empresa é obrigatório.',
      country_invalid:english?'Select a supported country.':'Seleccione um país suportado.',
      locality_required:english?'Province or city is required.':'A província ou cidade é obrigatória.',
      type_invalid:english?'Select a valid partner type.':'Seleccione um tipo de parceiro válido.',
      contact_name_required:english?"Contact person's name is required.":'O nome do responsável é obrigatório.',
      website_invalid:english?'Enter a valid company website URL.':'Indique um endereço válido para o website da empresa.',
      portfolio_invalid:english?'Enter a valid portfolio or reference URL.':'Indique um endereço válido para o portfólio ou referências.',
      field_too_long:english?'One or more fields exceed the allowed length.':'Um ou mais campos excedem o limite permitido.'
      };
      message(validation[error?.code]||(error instanceof TypeError?copy.failed:(error?.message||copy.failed)),'error');
    }finally{
      challengeToken='';
      try{if(turnstileWidget!==null&&window.turnstile)window.turnstile.reset(turnstileWidget);}catch{}
      securityMessage('Conclua a verificação de segurança para submeter.','Complete the security check to submit.');
      syncButton();
    }
  });
})();
