(()=>{
  'use strict';
  const form=document.getElementById('partnerForm');
  const status=document.getElementById('formStatus');
  const button=document.getElementById('submitPartner');
  if(!form||!status||!button)return;

  let serviceReady=false;
  const values=()=>[...document.querySelectorAll('#capabilities input:checked')].map(x=>x.value);
  const apiBase=()=>String(window.SOURCE_AO_RUNTIME?.apiBase||'').replace(/\/$/,'');
  const message=(text,type='')=>{status.textContent=text;status.className='status '+type};
  const track=(eventName,parameters={})=>window.hmatiasAnalytics?.track?.(eventName,parameters);
  const offlineMessage='O serviço de candidatura está temporariamente indisponível. Para apresentar a sua empresa, contacte a HMATIAS através de geral@comercialhmatiasps.com.';

  async function verifyService(){
    button.disabled=true;
    const base=apiBase();
    if(!base){message(offlineMessage,'error');return}
    message('A verificar a disponibilidade do serviço…');
    try{
      const res=await fetch(base+'/ready',{
        method:'GET',
        headers:{'accept':'application/json'},
        cache:'no-store'
      });
      const health=await res.json().catch(()=>null);
      if(!res.ok||health?.ok!==true||health?.ready!==true)throw new Error('service_not_ready');
      serviceReady=true;
      button.disabled=false;
      message('');
    }catch{
      serviceReady=false;
      button.disabled=true;
      message(offlineMessage,'error');
    }
  }

  void verifyService();

  form.addEventListener('submit',async event=>{
    event.preventDefault();
    if(!serviceReady){message(offlineMessage,'error');return}
    const capabilities=values();
    if(!capabilities.length){message('Selecione pelo menos uma capacidade comercial.','error');return}
    const data=new FormData(form);
    if(!data.get('email')&&!data.get('whatsapp')){message('Indique um email ou WhatsApp para contacto.','error');return}
    const consent=document.getElementById('confirmAccuracy')?.checked===true;
    if(!consent){message('É necessário aceitar a Política de Privacidade.','error');return}
    const base=apiBase();
    if(!base){serviceReady=false;button.disabled=true;message(offlineMessage,'error');return}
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
      privacy_consent:consent,
      capabilities,
      sectors:[]
    };
    button.disabled=true;
    message('A submeter candidatura…');
    try{
      const res=await fetch(base+'/api/partner-applications',{
        method:'POST',
        headers:{'content-type':'application/json','accept':'application/json'},
        body:JSON.stringify(payload),
        cache:'no-store'
      });
      const body=await res.json().catch(()=>null);
      if(!res.ok||body?.ok!==true||!body.reference)throw new Error(body?.error?.message||'Não foi possível submeter a candidatura.');
      const ref=body.reference;
      message((body.duplicate?'A candidatura já se encontra registada. ':'Candidatura registada na plataforma. ')+'Referência: '+ref+'. A avaliação e a confirmação de contacto dependem de acompanhamento pela equipa comercial. A candidatura não constitui aprovação da parceria.','ok');
      track(body.duplicate?'partner_application_duplicate':'partner_application_registered',{
        partner_type:String(data.get('partner_type')||'unknown'),
        country_code:String(data.get('country_code')||'unknown'),
        capability_count:capabilities.length
      });
      if(!body.duplicate)form.reset();
    }catch(error){
      message(error instanceof Error?error.message:'Não foi possível submeter a candidatura.','error');
    }finally{
      button.disabled=!serviceReady;
    }
  });
})();
