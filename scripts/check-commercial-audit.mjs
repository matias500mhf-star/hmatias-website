import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {validateHomeCssBundles} from './build-home-css.mjs';

validateHomeCssBundles();

const read=path=>readFileSync(path,'utf8');
const ptCatalogue=read('catalogo-obras.html');
const enCatalogue=read('work-catalogue.html');
assert.ok(!ptCatalogue.includes('<a href="karta.html">KARTA Wallet</a>'));
assert.ok(!enCatalogue.includes('<a href="karta-en.html">KARTA Wallet</a>'));
assert.ok(ptCatalogue.includes('href="credibilidade.html#projetos-digitais"'));
assert.ok(enCatalogue.includes('href="credibility.html#digital-projects"'));

for(const path of ['karta.html','karta-en.html']){
  const html=read(path);
  assert.match(html, /noindex,follow/i, 'Retired KARTA routes must not be indexed');
  assert.match(html, /SOURCE AO App/i, 'Retired routes must point visitors to the current digital project');
  assert.ok(html.includes('location.replace('), 'Retired routes must redirect to the current HMATIAS project information');
  assert.doesNotMatch(html, /KARTA Identity Wallet|Alpha/i, 'KARTA must not be presented as an active project');
}

const source=read('source-ao/index.html');
const sourceJs=read('source-ao/sourceao.js');
const partnerForm=read('source-ao/partner-application.html');
const partnerApi=read('source-ao/backend/src/partner-applications.js');
assert.ok(source.includes('O SOURCE AO organiza os requisitos; a equipa HMATIAS valida potenciais fornecedores, disponibilidade, preço e condições antes de apresentar uma cotação.'));
assert.ok(source.includes('A pesquisa pública é uma referência, não uma confirmação de fornecimento.'));
assert.ok(!source.includes('formol 37% 1L urgente'),'Do not use an unreviewed regulated chemical as a public example search.');
assert.ok(!source.includes('químicos · embalagem · componentes'),'Public Source AO category copy must not imply a verified chemical catalogue.');
assert.ok(sourceJs.includes("publicSearch:'Abrir pesquisa pública (Google)'"));
assert.ok(sourceJs.includes("publicSearch:'Open public search (Google)'"));
assert.ok(!source.includes('<strong data-i18n="cap2t">Supplier Discovery</strong>'));
assert.match(source,/sourceao[.]js[?]v=[a-zA-Z0-9._-]+/);
assert.ok(source.includes('class="source-header-email"') && source.includes('../images/contact-email.svg'));
assert.ok(partnerForm.includes('Empresas de outros mercados, incluindo Portugal e China'));
assert.ok(partnerForm.includes('mailto:geral@comercialhmatiasps.com'));
assert.ok(partnerApi.includes("const COUNTRIES=new Set(['AO','NA','ZA','CN','IN','TR','AE','PT','ES','DE','GB','US','BR','EG','ZM','CD','MZ','OT']);"));
for(const path of ['index.html','en.html']){
  const home=read(path);
  assert.ok(home.includes('class="home-proof"'),'Homepage proof row missing: '+path);
  assert.ok(home.includes('site-improvements.css'),'Responsive homepage refinements missing: '+path);
}

const events=read('analytics-events.js');
assert.ok(events.includes("form.dataset.hmatiasWebsiteIntake!=='true'"));
assert.ok(events.includes("track('generate_lead'"));
const loader=read('website-lead-client.js');
assert.ok(loader.includes('website-lead-intake.js?v='));
const client=read('website-lead-intake.js');
assert.ok(client.includes("window.hmatiasAnalytics?.confirmLead?.("));
assert.ok(client.includes("if(!response.ok||result?.saved!==true"));
assert.ok(client.includes('turnstileToken:challengeToken'));
assert.ok(client.includes('attribution:campaignAttribution()'));
assert.ok(client.includes("utm_source"));
assert.ok(client.includes("referrer_host"));

const allForms=['index.html','en.html','servicos-administrativos.html',
  'business-services.html','agendamento.html','booking.html',
  'clean.html','clean-en.html','rfq.html','rfq-en.html'];
for(const path of allForms){
  const html=read(path);
  assert.match(html,/analytics[.]js[?]v=[a-zA-Z0-9._-]+/,
    'Analytics script must be versioned: '+path);
  if(path==='index.html'||path==='en.html'){
    assert.match(html,/site-bootstrap[.]js[?]v=[a-zA-Z0-9._-]+/);
  }else if(path==='rfq.html'||path==='rfq-en.html'){
    assert.ok(!html.includes('website-lead-client.js'),
      'Smart RFQ must remain a local brief builder without a second registration / Turnstile flow: '+path);
    assert.ok(html.includes('rfq.js'),
      'Local Smart RFQ brief builder must remain available: '+path);
  }else{
    assert.match(html,/website-lead-client[.]js[?]v=[a-zA-Z0-9._-]+/,
      'Secure versioned client not loaded: '+path);
  }
}
for(const path of ['rfq.html','rfq-en.html']){
  const html=read(path);
  assert.equal((html.match(/id="rfqEmail"/g)||[]).length,1,'One contact email input: '+path);
  assert.equal((html.match(/id="rfqEmailSend"/g)||[]).length,1,'One email send link: '+path);
  assert.ok(!/<a id="rfqEmailSend"[^>]*data-quote-link/.test(html),
    'Email action must not be redirected as quote CTA: '+path);
}
assert.ok(read('rfq.js').includes("getElementById('rfqEmailSend')"));
const bootstrap=read('site-bootstrap.js');
assert.match(bootstrap,/website-lead-client[.]js[?]v=[a-zA-Z0-9._-]+/);
assert.ok(bootstrap.includes('growth-intelligence.js?v=20261009-email-cta1'));
assert.ok(bootstrap.includes('document.createTreeWalker(link, NodeFilter.SHOW_TEXT)'),
  'Official email normalization must preserve icon markup');
assert.ok(!bootstrap.includes('link.textContent = officialEmail'),
  'Official email normalization must not replace child icon markup');
for(const path of ['index.html','en.html','credibilidade.html','credibility.html']){
  const html=read(path);
  assert.match(html,/href="mailto:geral@comercialhmatiasps[.]com"><img[^>]+contact-email[.]svg/,
    'Official email icon missing from shared contact surface: '+path);
  assert.ok(html.includes('site-bootstrap.js?v=20261227-meta-lead1'),
    'Cache-busted email icon normalizer missing: '+path);
}
assert.ok(read('script.js').includes('const existing=target.querySelector'));
assert.ok(read('growth-intelligence.js').includes('[data-hmatias-email-alternative]'));
assert.ok(client.includes("id:'cleanQuoteForm'"));
assert.ok(!loader.includes("'smartRfqForm'"),
  'Smart RFQ is a local brief builder and must not be routed through the generic lead intake loader.');
assert.ok(!client.includes('smartRfqForm'),
  'The server lead intake must not inject a second RFQ registration or Turnstile challenge.');
const cleanCatalog=read('platform/astro-preview/src/scripts/clean-catalog.js');
assert.ok(cleanCatalog.includes("p('Dish Ninja','T518','kitchen','Líquido antimicrobiano para loiça, eficaz mesmo em água fria.','Anti-microbial dishwashing liquid that works even in cold water.','750ml | 3L | 5L | 25L')"),'Dish Ninja pack sizes must match the linked manufacturer catalogue');
assert.ok(cleanCatalog.includes("p('Shabba Delight','T517','kitchen','Limpador de forno e grelha de utilização simples, sem necessidade de pré-aquecimento.','User-friendly oven and grill cleaner that can be used without preheating.','500ml | 5L | 25L')"),'Shabba Delight pack sizes must match the linked manufacturer catalogue');
assert.ok(cleanCatalog.includes("com citronela para ajudar a afastar moscas e outros insectos"),'Bundu Lodge copy must reflect the manufacturer description');
assert.ok(cleanCatalog.includes("with citronella to help keep flies and other insects at bay"),'Bundu Lodge EN copy must reflect the manufacturer description');


for(const [path,anchors,labels] of [
  ['credibilidade.html',['orientacao-institucional','projetos-digitais'],['Capacidades apresentadas com limites claros.','Escopo explícito','Stock, preço, origem, prazo e logística requerem confirmação.']],
  ['credibility.html',['institutional-direction','digital-projects'],['Capabilities presented with clear limits.','Defined scope','Stock, price, origin, lead time and logistics require confirmation.']]
]){
  const html=read(path);
  assert.ok(html.includes('credibility-page.css?v=20261029-2'),'Credibility layout stylesheet missing: '+path);
  for(const anchor of anchors) assert.ok(html.includes('id="'+anchor+'"'),'Credibility anchor missing: '+path+'#'+anchor);
  for(const label of labels) assert.ok(html.includes(label),'Evidence-led credibility copy missing: '+path+' / '+label);
}
assert.match(read('index.html'),/Alterações de (?:âmbito|escopo) comunicadas antes de avançar/i);
assert.ok(read('en.html').includes('Scope changes are communicated before work proceeds'));

assert.ok(!read('credibilidade.html').includes('orientados pela nossa missão, visão e valores.'));
assert.ok(!read('credibility.html').includes('guided by our mission, vision and values.'));
const credibilityCss=read('credibility-page.css');
assert.ok(credibilityCss.includes('minmax(230px,1.65fr)'),'Desktop credibility footer needs room for contact addresses');
assert.ok(credibilityCss.includes('.hmatias-credibility footer .footer-grid>div:nth-child(4){grid-column:1/-1}'),'Tablet credibility footer contact must span the row');
console.log('PASS: credibility, institutional, Clean and Smart RFQ surfaces and consent-gated lead attribution align.');


const metaPixelLoader=read('tag-manager.js');
assert.ok(metaPixelLoader.includes("const metaPixelId = '1492867486297672'"),'Official Meta Pixel ID must be configured.');
assert.ok(metaPixelLoader.includes('window.Cookiebot.consent.marketing'),'Meta Pixel must remain behind Cookiebot Marketing consent.');
for(const eventName of ["'PageView'","'ViewContent'","'Contact'","'Lead'"]){
  assert.ok(metaPixelLoader.includes(eventName), 'Meta Pixel event missing: '+eventName);
}
assert.ok(metaPixelLoader.includes("window.fbq('set', 'autoConfig', false, metaPixelId)"),'Meta automatic matching must remain disabled.');
assert.ok(metaPixelLoader.includes('noindex') && metaPixelLoader.includes('privateSurface'),'Meta Pixel must exclude noindex and private routes.');
assert.ok(metaPixelLoader.includes("window.addEventListener('hmatias:lead-confirmed'"),'Meta Lead must listen to the trusted confirmation event.');
const metaIntake=read('website-lead-intake.js');
const metaRfq=read('source-ao/rfq.js');
assert.ok(metaIntake.includes("new CustomEvent('hmatias:lead-confirmed'"),'Website intake must dispatch a server-confirmed Meta Lead event.');
assert.ok(metaRfq.includes("new CustomEvent('hmatias:lead-confirmed'"),'SOURCE AO RFQ must dispatch a server-confirmed Meta Lead event.');
assert.ok(metaIntake.indexOf("if(!response.ok||result?.saved!==true") < metaIntake.indexOf("new CustomEvent('hmatias:lead-confirmed'"),'Website Meta Lead must follow saved-response validation.');
assert.ok(metaRfq.indexOf("if(result?.ok!==true") < metaRfq.indexOf("new CustomEvent('hmatias:lead-confirmed'"),'SOURCE AO Meta Lead must follow API confirmation.');
for(const path of ['privacidade.html','privacy.html']){
  const html=read(path);
  assert.ok(html.includes('Meta Pixel') && /marketing/i.test(html),'Meta Pixel Marketing disclosure missing: '+path);
}
assert.ok(read('website-lead-client.js').includes('website-lead-intake.js?v=20261227-meta-lead1'));
assert.ok(read('source-ao/rfq.html').includes('rfq.js?v=20261227-meta-lead1'));
