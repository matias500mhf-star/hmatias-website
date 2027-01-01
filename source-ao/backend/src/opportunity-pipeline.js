import {isAdmin,normalizeSearch} from './index.js';
import {isSafeDiscoveryUrl,htmlToText} from './collector-discovery.js';
import {buildOpportunityIntelligence} from './intelligence.js';

const TYPES=new Set(['rfq','tender','small-contract','maintenance','supply-request','subcontracting']);
const KINDS=new Set(['html_index','json_feed']);
const COUNTRIES=new Set(['AO','NA','ZA']);
const ADAPTERS=new Set(['generic','sncp_angola','cpbn_namibia','ocds_etenders_za','afdb_angola','world_bank_angola','ungm_angola']);
const MARKET_DEFAULTS={
  AO:{location:'Angola',currency:'AOA',offset:'+01:00'},
  NA:{location:'Namibia',currency:'NAD',offset:'+02:00'},
  ZA:{location:'South Africa',currency:'ZAR',offset:'+02:00'}
};
const now=()=>new Date().toISOString();
const parse=(v,f=[])=>{try{return JSON.parse(v||'[]')}catch{return f}};
const clean=(v,n=800)=>{
  if(v==null)return null;
  const s=String(v).trim();
  if(!s)return null;
  if(s.length>n)throw new Error('value_too_long');
  return s;
};
const json=(env,data,status=200)=>new Response(JSON.stringify(data),{status,headers:{
  'content-type':'application/json; charset=utf-8','cache-control':'no-store',
  'access-control-allow-origin':env.PUBLIC_ORIGIN||'https://comercialhmatiasps.com'
}});
const fail=(env,status,code,message)=>json(env,{ok:false,error:{code,message}},status);
const date=v=>{
  if(!v)return null;
  const d=new Date(v);
  return Number.isNaN(d.getTime())?null:d.toISOString();
};
const countryCode=v=>COUNTRIES.has(String(v||'').toUpperCase())?String(v).toUpperCase():'AO';
const marketDefaults=source=>MARKET_DEFAULTS[countryCode(source?.country_code)]||MARKET_DEFAULTS.AO;
const ymd=value=>new Date(value).toISOString().slice(0,10);

export function normalizeOpportunityTitle(value=''){
  return normalizeSearch(value)
    .replace(/\b(angola|publico|publica|public|tender|concurso|rfq)\b/g,' ')
    .replace(/\s+/g,' ').trim();
}

export function classifyOpportunityText(value=''){
  const text=normalizeSearch(value);
  const tags=[];
  let type='tender',sector='general',score=20;
  const hit=(terms,tag,points)=>{
    if(!terms.some(term=>text.includes(normalizeSearch(term))))return false;
    tags.push(tag);score+=points;return true;
  };
  if(hit(['limpeza','cleaning','higiene','detergente','desinfetante'],'hmatias-clean',38)){
    sector='cleaning-supplies';type='supply-request';
  }
  if(hit(['manutencao','maintenance','facilities','reparacao','repair'],'facilities',34)){
    if(sector==='general')sector='facilities-maintenance';
    type='maintenance';
  }
  if(hit(['material','fornecimento','supply','aquisicao','procurement','equipment','equipamento'],'supply',28)){
    if(sector==='general')sector='supply-procurement';
    if(type==='tender')type='supply-request';
  }
  if(hit(['construcao','construction','obra','reabilitacao','rehabilitation','pintura','civil'],'construction',34)){
    if(sector==='general')sector='construction';
  }
  if(hit(['ar condicionado','hvac','electrica','eletrica','electrical','canalizacao','plumbing','hidraulica','hydraulic'],'technical-services',30)){
    if(sector==='general')sector='technical-maintenance';
  }
  if(/\brfq\b|request for quotation|pedido de cotacao/.test(text))type='rfq';
  if(/subcontrat|subcontract/.test(text))type='subcontracting';
  if(/pequeno contrato|small contract/.test(text))type='small-contract';
  if(/concurso|tender|licitacao|procedimento/.test(text)&&!['rfq','maintenance','supply-request'].includes(type))type='tender';
  return {type:TYPES.has(type)?type:'tender',sector,fit_score:Math.min(100,score),fit_tags:[...new Set(tags)]};
}

export function extractReference(text=''){
  for(const re of [
    /(?:procurement\s+)?reference(?:\s+(?:number|no\.?))?\s*(?:\||:|-)?\s*([A-Z0-9][A-Z0-9./_-]{3,})/i,
    /(?:refer[eê]ncia|reference|ref\.?\b|processo|procedimento|concurso|rfq)\s*(?:n(?:umber|o|º|°)?\.?|#|:|-)?\s*([A-Z0-9][A-Z0-9./_-]{3,})/i,
    /\b([0-9]{2,}[A-Z]{0,3}\/[A-Z0-9./_-]{2,})\b/i
  ]){
    const m=String(text).match(re);
    if(m?.[1])return m[1].trim();
  }
  return null;
}

const monthNumber=name=>{
  const names=['january','february','march','april','may','june','july','august','september','october','november','december'];
  const needle=String(name||'').toLowerCase().slice(0,3);
  const i=names.findIndex(month=>month.slice(0,3)===needle);
  return i>=0?i+1:null;
};
const isoAt=(d,m,y,h=23,min=59,offset='+00:00')=>{
  d=Number(d);m=Number(m);y=Number(y);h=Number(h);min=Number(min);
  if(!d||!m||!y||d>31||m>12||h>23||min>59)return null;
  if(y<100)y+=2000;
  const value=`${String(y).padStart(4,'0')}-${String(m).padStart(2,'0')}-${String(d).padStart(2,'0')}T${String(h).padStart(2,'0')}:${String(min).padStart(2,'0')}:00${offset}`;
  const x=new Date(value);
  return Number.isNaN(x.getTime())?null:x.toISOString();
};

export function extractDeadline(text='',clock=Date.now(),offset='+00:00'){
  const src=String(text).replace(/\s+/g,' ');
  const windows=[];
  const key=/(prazo|data limite|limite de submiss[aã]o|deadline|submission deadline|encerramento|closing date|closing date and time)/ig;
  let k;
  while((k=key.exec(src)))windows.push(src.slice(k.index,k.index+200));
  if(!windows.length)return null;
  const found=[];
  for(const window of windows){
    let m;
    const iso=/\b(20\d{2})[-/.](0?[1-9]|1[0-2])[-/.]([0-2]?\d|3[01])(?:[ T](\d{1,2}):(\d{2}))?\b/g;
    while((m=iso.exec(window))){
      const x=isoAt(m[3],m[2],m[1],m[4]??23,m[5]??59,offset);if(x)found.push(x);
    }
    const eu=/\b([0-2]?\d|3[01])[-/.](0?[1-9]|1[0-2])[-/.](20\d{2}|\d{2})(?:\s+(\d{1,2}):(\d{2}))?\b/g;
    while((m=eu.exec(window))){
      const x=isoAt(m[1],m[2],m[3],m[4]??23,m[5]??59,offset);if(x)found.push(x);
    }
    const words=/\b([0-2]?\d|3[01])(?:st|nd|rd|th)?[\s-]+(Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:tember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)[\s,-]+(20\d{2})(?:\s+(\d{1,2}):(\d{2}))?\b/gi;
    while((m=words.exec(window))){
      const x=isoAt(m[1],monthNumber(m[2]),m[3],m[4]??23,m[5]??59,offset);if(x)found.push(x);
    }
  }
  return found.filter(x=>new Date(x).getTime()>=clock-86400000).sort()[0]||null;
}

export function extractOpportunityLinks(html='',base=''){
  const out=[],seen=new Set();
  const re=/<a\b[^>]*href\s*=\s*["']([^"'#]+)["'][^>]*>([\s\S]*?)<\/a>/gi;
  let m;
  while((m=re.exec(String(html)))){
    let url;
    try{url=new URL(m[1],base).toString()}catch{continue}
    if(!isSafeDiscoveryUrl(url)||seen.has(url))continue;
    const label=htmlToText(m[2]).slice(0,300);
    const hay=normalizeSearch(`${label} ${url}`);
    if(!/(concurso|tender|licitacao|procedimento|aquisicao|procurement|fornecimento|supply|rfq|manutencao|maintenance|facilities|facility|reabilitacao|construction|obra|limpeza|cleaning|canalizacao|plumbing|reparacao|repair|infraestrutura|infrastructure|hidraulica|hydraulic|hvac|electrica|eletrica|electrical)/.test(hay))continue;
    seen.add(url);out.push({url,label});
  }
  return out;
}
export function extractAfdbAngolaLinks(html='',base=''){
  const source=String(html||''),out=[],seen=new Set();
  const re=/<a\b[^>]*href\s*=\s*["']([^"'#]+)["'][^>]*>([\s\S]*?)<\/a>/gi;
  let m;
  while((m=re.exec(source))){
    let url;
    try{url=new URL(m[1],base).toString()}catch{continue}
    if(!isSafeDiscoveryUrl(url)||seen.has(url))continue;
    const label=htmlToText(m[2]).slice(0,400);
    const hay=normalizeSearch(label+' '+url);
    if(!/\bangola\b/.test(hay))continue;
    if(!/(construction|construcao|rehabilitation|reabilitacao|works|obra|supply|fornecimento|equipment|equipamento|water|agua|sanitation|saneamento|building|edificio|road|estrada|electrical|eletrica|irrigation|irrigacao|maintenance|manutencao)/.test(hay))continue;
    seen.add(url);out.push({url,label});
  }
  return out;
}

export function extractUngmNoticeLinks(html='',base=''){
  const source=String(html||''),out=[],seen=new Set();
  const re=/<a\b[^>]*href\s*=\s*["']([^"'#]+)["'][^>]*>([\s\S]*?)<\/a>/gi;
  let m;
  while((m=re.exec(source))){
    let url;
    try{url=new URL(m[1],base).toString()}catch{continue}
    const path=new URL(url).pathname;
    if(!isSafeDiscoveryUrl(url)||seen.has(url)||!/^\/Public\/Notice\/\d+\/?$/i.test(path))continue;
    const label=htmlToText(m[2]).slice(0,400);
    seen.add(url);out.push({url,label});
  }
  return out;
}

export function extractCpbnBidLinks(html='',base=''){
  const source=String(html||''),out=[],seen=new Set();
  const re=/<a\b[^>]*href\s*=\s*["']([^"'#]+)["'][^>]*>([\s\S]*?)<\/a>/gi;
  let m;
  while((m=re.exec(source))){
    let url;
    try{url=new URL(m[1],base).toString()}catch{continue}
    const parsed=new URL(url);
    if(!isSafeDiscoveryUrl(url)||seen.has(url)||!/\/index\/bid\/\d+\/?$/.test(parsed.pathname))continue;
    const before=source.slice(Math.max(0,m.index-1800),m.index);
    const headings=[...before.matchAll(/<h[2-5]\b[^>]*>([\s\S]*?)<\/h[2-5]>/gi)];
    const heading=headings.length?htmlToText(headings[headings.length-1][1]):'';
    const label=(heading||htmlToText(m[2])||'CPBN bid').slice(0,300);
    seen.add(url);out.push({url,label});
  }
  return out;
}

const pageTitle=html=>{
  const h1=String(html).match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i);
  if(h1)return htmlToText(h1[1]).slice(0,260);
  const title=String(html).match(/<title\b[^>]*>([\s\S]*?)<\/title>/i);
  return title?htmlToText(title[1]).slice(0,260):null;
};

async function sha(value){
  const d=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value));
  return [...new Uint8Array(d)].map(x=>x.toString(16).padStart(2,'0')).join('');
}

async function readLimited(res,limit){
  if(!res.body)return '';
  const reader=res.body.getReader(),chunks=[];let total=0;
  while(true){
    const {done,value}=await reader.read();if(done)break;
    total+=value.byteLength;
    if(total>limit){await reader.cancel();throw new Error('source_too_large')}
    chunks.push(value);
  }
  const bytes=new Uint8Array(chunks.reduce((n,c)=>n+c.byteLength,0));
  let offset=0;for(const c of chunks){bytes.set(c,offset);offset+=c.byteLength}
  return new TextDecoder().decode(bytes);
}

async function fetchText(url,limit=450000){
  let current=url;
  for(let i=0;i<=3;i++){
    if(!isSafeDiscoveryUrl(current))throw new Error('unsafe_source_url');
    const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),5000);
    let res;
    try{
      res=await fetch(current,{redirect:'manual',signal:controller.signal,headers:{accept:'text/html,application/json,text/plain;q=0.9,*/*;q=0.2'}});
    }finally{clearTimeout(timer)}
    if([301,302,303,307,308].includes(res.status)){
      const location=res.headers.get('location');
      if(!location)throw new Error('redirect_without_location');
      current=new URL(location,current).toString();continue;
    }
    if(!res.ok)throw new Error(`http_${res.status}`);
    return {url:current,type:(res.headers.get('content-type')||'').toLowerCase(),text:await readLimited(res,limit)};
  }
  throw new Error('too_many_redirects');
}

function normalizeCandidate(input,source){
  const title=clean(input.title||input.name,260);
  const sourceUrl=clean(input.source_url||input.url,1200);
  if(!title)throw new Error('title_required');
  if(!sourceUrl||!isSafeDiscoveryUrl(sourceUrl))throw new Error('source_url_invalid');
  const market=marketDefaults(source);
  const country=countryCode(input.country_code||source.country_code);
  const combined=[title,input.scope_summary,input.description,input.sector].filter(Boolean).join(' ');
  const fit=classifyOpportunityText(combined);
  return {
    title,normalized_title:normalizeOpportunityTitle(title),
    issuer:clean(input.issuer,220)||source.name,
    location:clean(input.location,180)||MARKET_DEFAULTS[country]?.location||market.location,
    country_code:country,
    currency_code:clean(input.currency_code,3)||source.currency_code||MARKET_DEFAULTS[country]?.currency||market.currency,
    reference:clean(input.reference,120)||extractReference(combined),
    published_at:date(input.published_at),
    deadline:date(input.deadline)||extractDeadline(combined,Date.now(),MARKET_DEFAULTS[country]?.offset||market.offset),
    source_url:sourceUrl,scope_summary:clean(input.scope_summary||input.description,1200),
    evidence_excerpt:clean(input.evidence_excerpt||input.description,1800),
    opportunity_type:TYPES.has(input.type)?input.type:fit.type,sector:clean(input.sector,120)||fit.sector,
    fit_score:Number.isFinite(Number(input.fit_score))?Math.max(0,Math.min(100,Number(input.fit_score))):fit.fit_score,
    fit_tags:Array.isArray(input.fit_tags)?input.fit_tags.slice(0,12):fit.fit_tags,source_checked_at:now()
  };
}

export function normalizeCpbnBidPage(html,pageUrl,source,clock=Date.now()){
  const text=htmlToText(String(html||'')).replace(/\s+/g,' ').trim();
  const pick=re=>{
    const match=text.match(re);
    return match?.[1]?match[1].trim():null;
  };
  const description=pick(/Description of the Bid\s*:?[\s|]*?(.*?)\s+Procurement Reference Number/i);
  const institution=pick(/Institution\s*:?[\s|]*?(.*?)\s+Description of the Bid/i);
  const category=pick(/Category\s*:?[\s|]*?(.*?)\s+Institution/i);
  const documentPrice=pick(/Bid Document Price\s*:?[\s|]*?(.*?)\s+Address for the Collection/i);
  const submissionAddress=pick(/Address for the Collection\s*&?\s*Submission of Documents\s*:?[\s|]*?(.*?)\s+Date of Issue/i);
  const preBid=pick(/(?:Non-compulsory\s+)?Pre-Bid Meeting\/Site Visit\s*:?[\s|]*?(.*?)\s+(?:Documents|$)/i);
  const fallbackTitle=pageTitle(html);
  const title=(description&&description.length>8?description:
    (fallbackTitle&&!/^bid details$/i.test(fallbackTitle)?fallbackTitle:'Namibia public procurement opportunity'));
  const evidence=[
    category?'Category: '+category:null,
    institution?'Institution: '+institution:null,
    description,
    documentPrice?'Bid document price: '+documentPrice:null,
    submissionAddress?'Collection/submission: '+submissionAddress:null,
    preBid?'Pre-bid/site visit: '+preBid:null
  ].filter(Boolean).join('. ');
  return normalizeCandidate({
    title,
    issuer:institution||source.name,
    location:'Namibia',
    country_code:'NA',
    currency_code:'NAD',
    reference:extractReference(text),
    deadline:extractDeadline(text,clock,'+02:00'),
    source_url:pageUrl,
    description:evidence,
    evidence_excerpt:evidence
  },source);
}
export function normalizeAfdbAngolaPage(html,pageUrl,source,clock=Date.now()){
  const text=htmlToText(String(html||'')).replace(/\s+/g,' ').trim();
  const title=pageTitle(html)||'AfDB Angola procurement notice';
  if(!/\bangola\b/i.test(title+' '+text.slice(0,6000)))return null;
  const summary=text.slice(0,1800);
  return normalizeCandidate({
    title,issuer:source.name,location:'Angola',country_code:'AO',currency_code:'AOA',
    reference:extractReference(text),deadline:extractDeadline(text,clock,'+01:00'),
    source_url:pageUrl,description:summary,evidence_excerpt:summary
  },source);
}

export function normalizeUngmNoticePage(html,pageUrl,source,clock=Date.now()){
  const text=htmlToText(String(html||'')).replace(/\s+/g,' ').trim();
  const title=pageTitle(html)||'UNGM Angola procurement opportunity';
  const beneficiary=/Beneficiary countries? or territories\s*:\s*Angola/i.test(text)||/Beneficiary countries?\/territories\s*:\s*Angola/i.test(text);
  if(!beneficiary)return null;
  const summary=text.slice(0,1800);
  return normalizeCandidate({
    title,issuer:source.name,location:'Angola',country_code:'AO',currency_code:'AOA',
    reference:extractReference(text),deadline:extractDeadline(text,clock,'+01:00'),
    source_url:pageUrl,description:summary,evidence_excerpt:summary
  },source);
}

export function normalizeWorldBankNotice(row,source,clock=Date.now()){
  const country=normalizeSearch(row?.project_ctry_name||row?.country||'');
  if(!country.includes('angola'))return null;
  const deadline=date(row?.submission_deadline_date||row?.submission_date||row?.deadline);
  if(deadline&&new Date(deadline).getTime()<clock-86400000)return null;
  const noticeText=htmlToText(row?.notice_text||row?.description||'').replace(/\s+/g,' ').trim();
  const title=clean(row?.notice_title||row?.title||row?.project_name||noticeText.slice(0,220)||'World Bank Angola procurement notice',260);
  const id=clean(row?.id,180);
  const sourceUrl=id
    ?'https://projects.worldbank.org/en/projects-operations/procurement-detail/'+encodeURIComponent(id)
    :source.source_url;
  const description=[row?.notice_type,row?.procurement_method,row?.project_name,noticeText].filter(Boolean).join(' ').slice(0,1800);
  return normalizeCandidate({
    title,
    issuer:row?.contact_organization||row?.executing_agency||row?.borrower||row?.project_name||source.name,
    location:'Angola',country_code:'AO',currency_code:'AOA',
    reference:row?.procurement_reference||row?.reference_no||row?.reference||id,
    published_at:row?.noticedate||row?.publish_date,
    deadline,
    source_url:sourceUrl,
    description,
    evidence_excerpt:description,
    sector:row?.sector
  },source);
}

export function normalizeOcdsRelease(release,source,clock=Date.now()){
  const tender=release?.tender||{};
  const status=normalizeSearch(tender.status||'');
  if(['cancelled','complete','unsuccessful'].includes(status))return null;
  const deadline=date(tender?.tenderPeriod?.endDate);
  if(deadline&&new Date(deadline).getTime()<clock-86400000)return null;
  const items=Array.isArray(tender.items)?tender.items:[];
  const itemText=items.map(x=>x?.description||x?.classification?.description||'').filter(Boolean).join('; ');
  const details=[tender.title,tender.description,tender.procurementMethodDetails,itemText].filter(Boolean).join(' ');
  const ocid=clean(release?.ocid,180);
  const sourceUrl=ocid
    ?`https://ocds-api.etenders.gov.za/api/OCDSReleases/release/${encodeURIComponent(ocid)}`
    :source.source_url;
  return normalizeCandidate({
    title:tender.title||tender.description||tender.id||ocid||'South Africa public procurement opportunity',
    issuer:release?.buyer?.name||source.name,
    location:'South Africa',
    country_code:'ZA',
    currency_code:'ZAR',
    reference:tender.id||ocid,
    published_at:release?.date,
    deadline,
    source_url:sourceUrl,
    description:details,
    evidence_excerpt:details
  },source);
}

export function buildSourceFetchUrl(source,clock=Date.now()){
  if(source?.adapter==='world_bank_angola'){
    const u=new URL(source.source_url);
    u.searchParams.set('format','json');
    u.searchParams.set('rows','100');
    u.searchParams.set('os','0');
    u.searchParams.set('apilang','en');
    u.searchParams.set('project_ctry_name','Angola');
    u.searchParams.set('srt','noticedate');
    u.searchParams.set('order','desc');
    u.searchParams.set('deadline_strdate',ymd(clock));
    return u.toString();
  }
  if(source?.adapter!=='ocds_etenders_za')return source.source_url;
  const u=new URL(source.source_url);
  u.searchParams.set('dateFrom',ymd(clock-7*86400000));
  u.searchParams.set('dateTo',ymd(clock));
  u.searchParams.set('PageNumber','1');
  u.searchParams.set('PageSize','100');
  return u.toString();
}


const SNCP_HOST='compraspublicas.minfin.gov.ao';
const SNCP_API_PATH='/ComprasPublicas/servicos/anunciopublico/listar';
const SNCP_PORTAL_ROOT='https://compraspublicas.minfin.gov.ao/ComprasPublicas/';
const SNCP_PAGE_SIZE=50;
const SNCP_MAX_PAGES=3;

export function parseSncpAngolaDate(value,{endOfDay=false}={}){
  if(!value)return null;
  const input=String(value).trim();
  const local=input.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})(?:\s+(\d{1,2}):(\d{2})(?::(\d{2}))?)?$/);
  if(!local)return date(input);
  const [,day,month,year,hour,minute,second]=local;
  const hasTime=hour!=null;
  const time=hasTime
    ?`${String(hour).padStart(2,'0')}:${minute}:${second||'00'}`
    :endOfDay?'23:59:59':'00:00:00';
  return date(`${year}-${month.padStart(2,'0')}-${day.padStart(2,'0')}T${time}+01:00`);
}

export function buildSncpAngolaRequestBody({page=1,pageSize=SNCP_PAGE_SIZE,nowMs=Date.now(),lookbackDays=90}={}){
  const todayInLuanda=new Date(Number(nowMs)+60*60*1000);
  todayInLuanda.setUTCHours(0,0,0,0);
  const days=Math.max(1,Math.min(365,Math.floor(Number(lookbackDays)||90)));
  const start=new Date(todayInLuanda.getTime()-days*86400000);
  const asInputDate=value=>{
    const day=String(value.getUTCDate()).padStart(2,'0');
    const month=String(value.getUTCMonth()+1).padStart(2,'0');
    return day+'/'+month+'/'+value.getUTCFullYear();
  };
  return {
    nuReferencia:null,
    idVpdOd:null,
    tipoProcedimentoSNCP:null,
    objetoContrato:null,
    noProvincia:null,
    dsAnuncio:null,
    dtPublicacaoInicio:asInputDate(start),
    dtPublicacaoFim:asInputDate(todayInLuanda),
    dtApresInicio:null,
    dtApresFim:null,
    situacao:null,
    ivOrder:'5 desc',
    paginaAtual:Math.max(1,Math.floor(Number(page)||1)),
    itensPorPagina:Math.max(1,Math.min(100,Math.floor(Number(pageSize)||SNCP_PAGE_SIZE)))
  };
}

export function normalizeSncpAngolaNotice(row,source,clock=Date.now()){
  if(!row||typeof row!=='object')return null;
  const status=normalizeSearch(row.situacaoPcp||'');
  if(['cancelado','cancelada','anulado','anulada','revogado','revogada','suspenso','suspensa','concluido','concluida','encerrado','encerrada','adjudicado','adjudicada','deserto'].includes(status))return null;
  const reference=clean(row.numeroPcp,120);
  if(!reference)return null;
  const deadline=parseSncpAngolaDate(row.dtContadorFim||row.limite,{endOfDay:true});
  if(!deadline||new Date(deadline).getTime()<=clock)return null;
  const title=clean(row.descricao||row.referenciaDoc||reference,260);
  if(!title)return null;
  const issuer=clean(row.epc,220)||source.name;
  const execution=clean(row.provinciaExecucao,180);
  const context=[
    row.tipoProcedimento?'Procedimento: '+clean(row.tipoProcedimento,160):null,
    row.tipoContrato?'Objecto do contrato: '+clean(row.tipoContrato,180):null,
    execution?'Local de execução: '+execution: null,
    row.dsCriterioAdjudicacao?'Critério de adjudicação: '+clean(row.dsCriterioAdjudicacao,180):null,
    row.referenciaDoc&&row.referenciaDoc!==title?'Referência documental: '+clean(row.referenciaDoc,400):null
  ].filter(Boolean).join('. ');
  const root=new URL(SNCP_PORTAL_ROOT);
  let sourceUrl;
  if(String(row.flOrigem||'').toUpperCase()==='M'&&row.cdAnuncioSncp!=null){
    sourceUrl=new URL('AnuncioPdfServlet',root);
    sourceUrl.searchParams.set('cdAnuncioSncp',String(row.cdAnuncioSncp));
  }else if(row.codigo!=null){
    sourceUrl=new URL('EspelhoProcedimentoEletronicoServlet',root);
    sourceUrl.searchParams.set('inCdConcursoPublico',String(row.codigo));
  }else{
    sourceUrl=new URL('#!/anuncios',root);
  }
  return normalizeCandidate({
    title,
    issuer,
    location:execution?execution+', Angola':'Angola',
    country_code:'AO',
    currency_code:'AOA',
    reference,
    published_at:parseSncpAngolaDate(row.publicacao||row.inicio),
    deadline,
    source_url:sourceUrl.toString(),
    description:context,
    evidence_excerpt:context
  },source);
}

async function fetchSncpAngolaPage(source,page=1){
  const endpoint=new URL(source.source_url);
  if(endpoint.hostname.toLowerCase()!==SNCP_HOST||endpoint.pathname!==SNCP_API_PATH||!isSafeDiscoveryUrl(endpoint.toString())){
    throw new Error('sncp_source_url_not_approved');
  }
  const retryDelays=[450,1100];
  for(let attempt=0;attempt<=retryDelays.length;attempt++){
    const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),8000);
    let response;
    try{
      try{
        response=await fetch(endpoint.toString(),{
          method:'POST',
          redirect:'manual',
          signal:controller.signal,
          headers:{
            accept:'application/json, text/plain, */*',
            'content-type':'application/json;charset=UTF-8',
            'accept-language':'pt-AO,pt;q=0.9,en;q=0.8',
            origin:'https://compraspublicas.minfin.gov.ao',
            referer:'https://compraspublicas.minfin.gov.ao/ComprasPublicas/'
          },
          body:JSON.stringify(buildSncpAngolaRequestBody({page,pageSize:SNCP_PAGE_SIZE}))
        });
      }catch(error){
        const timedOut=error?.name==='AbortError';
        const networkFailure=error instanceof TypeError;
        if((timedOut||networkFailure)&&attempt<retryDelays.length){
          await new Promise(resolve=>setTimeout(resolve,retryDelays[attempt]));
          continue;
        }
        if(timedOut) throw new Error('sncp_timeout');
        if(networkFailure) throw new Error('sncp_network_error');
        throw error;
      }
    }finally{clearTimeout(timer)}

    if([301,302,303,307,308].includes(response.status))throw new Error('sncp_redirect_rejected');
    if([408,425,429,500,502,503,504].includes(response.status)&&attempt<retryDelays.length){
      await new Promise(resolve=>setTimeout(resolve,retryDelays[attempt]));
      continue;
    }
    if(!response.ok)throw new Error(`sncp_http_${response.status}`);
    const body=await readLimited(response,1200000);
    const normalizedBody=(body.charCodeAt(0)===0xFEFF?body.slice(1):body).trim();
    if(!normalizedBody&&attempt<retryDelays.length){
      await new Promise(resolve=>setTimeout(resolve,retryDelays[attempt]));
      continue;
    }
    let payload;
    try{payload=JSON.parse(normalizedBody)}catch{
      const contentType=(response.headers.get('content-type')||'unknown').slice(0,100);
      const contentEncoding=(response.headers.get('content-encoding')||'identity').slice(0,40);
      const prefix=normalizedBody.startsWith('<')?'html':
        normalizedBody.startsWith('{')?'object-like':
        normalizedBody.startsWith('[')?'array-like':
        normalizedBody.length===0?'empty':'other';
      const byteLength=new TextEncoder().encode(body).byteLength;
      throw new Error(`sncp_json_invalid(content_type=${contentType};encoding=${contentEncoding};bytes=${byteLength};prefix=${prefix};attempts=${attempt+1})`);
    }
    const rows=payload?.objetoRetorno?.data?.lista;
    if(Number(payload?.codigoRetorno)!==200||!Array.isArray(rows))throw new Error('sncp_response_shape_invalid');
    return {
      rows,
      totalRecords:Math.max(0,Number(payload?.objetoRetorno?.data?.totalRegistros)||0)
    };
  }
  throw new Error('sncp_retry_exhausted');
}

async function upsert(env,source,c){
  const host=new URL(c.source_url).hostname.toLowerCase();
  const key=await sha([c.country_code,normalizeSearch(c.reference||''),c.normalized_title,c.deadline?.slice(0,10)||'',host].join('|'));
  const existing=await env.SOURCE_AO_DB.prepare(
    'SELECT id FROM opportunities WHERE source_url=? OR (? IS NOT NULL AND reference=? AND country_code=?) LIMIT 1'
  ).bind(c.source_url,c.reference,c.reference,c.country_code).first();
  const id='opp_candidate_'+key.slice(0,24),status=existing?'duplicate':'pending';
  await env.SOURCE_AO_DB.prepare(`
    INSERT INTO opportunity_candidates(
      id,source_id,title,normalized_title,issuer,location,country_code,currency_code,reference,published_at,deadline,source_url,
      scope_summary,evidence_excerpt,source_checked_at,opportunity_type,sector,fit_score,fit_tags_json,
      dedupe_key,status,promoted_opportunity_id,last_seen_at
    ) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)
    ON CONFLICT(dedupe_key) DO UPDATE SET
      title=excluded.title,issuer=excluded.issuer,location=excluded.location,
      country_code=excluded.country_code,currency_code=excluded.currency_code,
      reference=coalesce(excluded.reference,opportunity_candidates.reference),
      published_at=coalesce(excluded.published_at,opportunity_candidates.published_at),
      deadline=coalesce(excluded.deadline,opportunity_candidates.deadline),
      source_url=excluded.source_url,scope_summary=coalesce(excluded.scope_summary,opportunity_candidates.scope_summary),
      evidence_excerpt=coalesce(excluded.evidence_excerpt,opportunity_candidates.evidence_excerpt),
      source_checked_at=excluded.source_checked_at,opportunity_type=excluded.opportunity_type,
      sector=excluded.sector,fit_score=max(opportunity_candidates.fit_score,excluded.fit_score),
      fit_tags_json=excluded.fit_tags_json,last_seen_at=excluded.last_seen_at,
      status=CASE
        WHEN opportunity_candidates.status='pending' AND excluded.status='duplicate' THEN 'duplicate'
        ELSE opportunity_candidates.status
      END,
      promoted_opportunity_id=coalesce(opportunity_candidates.promoted_opportunity_id,excluded.promoted_opportunity_id)
  `).bind(
    id,source.id,c.title,c.normalized_title,c.issuer,c.location,c.country_code,c.currency_code,c.reference,c.published_at,c.deadline,c.source_url,
    c.scope_summary,c.evidence_excerpt,c.source_checked_at,c.opportunity_type,c.sector,c.fit_score,JSON.stringify(c.fit_tags),
    key,status,existing?.id||null,now()
  ).run();
  return status;
}

async function scanHtml(env,source,raw){
  const sourceHost=new URL(raw.url).hostname.toLowerCase();
  const discovered=source.adapter==='cpbn_namibia'
    ?extractCpbnBidLinks(raw.text,raw.url)
    :source.adapter==='afdb_angola'
      ?extractAfdbAngolaLinks(raw.text,raw.url)
      :source.adapter==='ungm_angola'
        ?extractUngmNoticeLinks(raw.text,raw.url)
        :extractOpportunityLinks(raw.text,raw.url);
  const expandedAdapters=new Set(['cpbn_namibia','afdb_angola','ungm_angola']);
  const links=discovered
    .filter(link=>new URL(link.url).hostname.toLowerCase()===sourceHost)
    .slice(0,expandedAdapters.has(source.adapter)?12:4);
  let seen=0;
  for(const link of links){
    try{
      const page=await fetchText(link.url,350000);
      if(!page.type.includes('text/html')&&!page.type.includes('text/plain'))continue;
      let c;
      if(source.adapter==='cpbn_namibia'){
        c=normalizeCpbnBidPage(page.text,page.url,source,Date.now());
      }else if(source.adapter==='afdb_angola'){
        c=normalizeAfdbAngolaPage(page.text,page.url,source,Date.now());
      }else if(source.adapter==='ungm_angola'){
        c=normalizeUngmNoticePage(page.text,page.url,source,Date.now());
      }else{
        const text=htmlToText(page.text).slice(0,12000),title=pageTitle(page.text)||link.label||'Oportunidade pública';
        const summary=text.slice(0,1200);
        const market=marketDefaults(source);
        c=normalizeCandidate({title,issuer:source.name,location:market.location,country_code:source.country_code,
          currency_code:source.currency_code,reference:extractReference(text),
          deadline:extractDeadline(text,Date.now(),market.offset),source_url:page.url,description:summary,evidence_excerpt:summary},source);
      }
      if(!c)continue;
      await upsert(env,source,c);seen++;
    }catch{}
  }
  return {links_found:links.length,candidates_seen:seen,adapter:source.adapter||'generic'};
}

async function scanJson(env,source,raw){
  const data=JSON.parse(raw.text);
  const ocds=Array.isArray(data?.releases);
  const wb=source.adapter==='world_bank_angola';
  let rows;
  if(wb){
    const notices=data?.procnotices;
    rows=Array.isArray(notices)?notices:(notices&&typeof notices==='object'?Object.values(notices):[]);
  }else{
    rows=ocds?data.releases:(Array.isArray(data)?data:(data?.results||data?.opportunities||data?.items||[]));
  }
  if(!Array.isArray(rows))throw new Error('json_feed_shape_invalid');
  let seen=0;
  for(const row of rows.slice(0,100)){
    try{
      const candidate=wb?normalizeWorldBankNotice(row,source):ocds?normalizeOcdsRelease(row,source):normalizeCandidate(row,source);
      if(!candidate)continue;
      await upsert(env,source,candidate);seen++;
    }catch{}
  }
  return {links_found:0,candidates_seen:seen,format:wb?'world-bank':ocds?'ocds':'json'};
}


export function buildSncpScanPagePlan({nextPage=2,totalPages=1,maxPages=SNCP_MAX_PAGES}={}){
  const total=Math.max(1,Math.floor(Number(totalPages)||1));
  const limit=Math.max(1,Math.min(10,Math.floor(Number(maxPages)||SNCP_MAX_PAGES)));
  const pages=[1];
  if(total===1)return {pages,nextPage:2};
  let current=Math.floor(Number(nextPage)||2);
  if(current<2||current>total)current=2;
  let visited=0;
  while(pages.length<limit&&visited<total-1){
    if(current>total)current=2;
    pages.push(current);
    current++;
    visited++;
  }
  if(current>total)current=2;
  return {pages,nextPage:current};
}

async function scanSncpAngola(env,source){
  let rowsFetched=0,candidatesSeen=0,totalRecords=0;
  let cursor={};
  try{cursor=JSON.parse(source.scan_cursor_json||'{}')}catch{}
  const first=await fetchSncpAngolaPage(source,1);
  totalRecords=first.totalRecords;
  const totalPages=Math.max(1,Math.ceil(totalRecords/SNCP_PAGE_SIZE));
  const plan=buildSncpScanPagePlan({
    nextPage:cursor.next_page,
    totalPages,
    maxPages:SNCP_MAX_PAGES
  });
  const pages=new Map([[1,first]]);
  for(const page of plan.pages.slice(1)){
    pages.set(page,await fetchSncpAngolaPage(source,page));
  }
  for(const page of plan.pages){
    const result=pages.get(page);
    rowsFetched+=result.rows.length;
    for(const row of result.rows){
      const candidate=normalizeSncpAngolaNotice(row,source);
      if(!candidate)continue;
      await upsert(env,source,candidate);
      candidatesSeen++;
    }
  }
  const nextCursor={
    next_page:plan.nextPage,
    total_pages:totalPages,
    total_records:totalRecords,
    last_scan_at:now(),
    lookback_days:90
  };
  await env.SOURCE_AO_DB.prepare(
    'UPDATE opportunity_sources SET scan_cursor_json=? WHERE id=?'
  ).bind(JSON.stringify(nextCursor),source.id).run();
  return {
    adapter:'sncp_angola',
    pages_scanned:plan.pages.length,
    pages:plan.pages,
    next_page:plan.nextPage,
    total_pages:totalPages,
    records_fetched:rowsFetched,
    total_records:totalRecords,
    candidates_seen:candidatesSeen
  };
}

async function dueSources(env,limit,sourceId=''){
  if(sourceId){
    const source=await env.SOURCE_AO_DB.prepare(
      "SELECT * FROM opportunity_sources WHERE id=? AND active=1 AND country_code='AO' LIMIT 1"
    ).bind(sourceId).first();
    return source?[source]:[];
  }
  const rows=await env.SOURCE_AO_DB.prepare(
    "SELECT * FROM opportunity_sources WHERE active=1 AND country_code='AO' ORDER BY priority ASC,coalesce(last_checked_at,'1970-01-01') ASC LIMIT 20"
  ).all();
  const clock=Date.now();
  return (rows.results||[]).filter(s=>!s.last_checked_at||
    new Date(s.last_checked_at).getTime()+(Number(s.scan_interval_minutes)||60)*60000<=clock
  ).slice(0,Math.max(1,Math.min(5,Number(limit)||2)));
}

export async function scanOpportunitySources(env,{limitSources=2,sourceId=''}={}){
  const sources=await dueSources(env,limitSources,sourceId),results=[];
  for(const source of sources){
    const stamp=now();
    try{
      const result=source.adapter==='sncp_angola'
        ?await scanSncpAngola(env,source)
        :await (async()=>{
          const raw=await fetchText(buildSourceFetchUrl(source));
          return source.source_kind==='json_feed'?scanJson(env,source,raw):scanHtml(env,source,raw);
        })();
      await env.SOURCE_AO_DB.prepare(
        'UPDATE opportunity_sources SET last_checked_at=?,last_success_at=?,last_error=NULL,updated_at=? WHERE id=?'
      ).bind(stamp,stamp,stamp,source.id).run();
      results.push({source_id:source.id,status:'completed',...result});
    }catch(error){
      const message=(error instanceof Error?error.message:'scan_failed').slice(0,300);
      await env.SOURCE_AO_DB.prepare(
        'UPDATE opportunity_sources SET last_checked_at=?,last_error=?,updated_at=? WHERE id=?'
      ).bind(stamp,message,stamp,source.id).run();
      results.push({source_id:source.id,status:'failed',error:message});
    }
  }
  return {sources_processed:results.length,results};
}

export async function listOpportunitySources(request,env){
  if(!isAdmin(request,env))return fail(env,401,'unauthorized','Admin authorization required.');
  const rows=await env.SOURCE_AO_DB.prepare(
    'SELECT id,name,source_url,source_kind,country_code,currency_code,adapter,active,priority,scan_interval_minutes,last_checked_at,last_success_at,last_error FROM opportunity_sources ORDER BY country_code,priority ASC,name ASC'
  ).all();
  return json(env,{ok:true,sources:rows.results||[]});
}

export async function upsertOpportunitySource(request,env){
  if(!isAdmin(request,env))return fail(env,401,'unauthorized','Admin authorization required.');
  let input;try{input=await request.json()}catch{return fail(env,400,'invalid_json','A JSON body is required.')}
  let name,url,kind,adapter,country,currency;
  try{
    name=clean(input?.name,220);url=clean(input?.source_url,1200);kind=clean(input?.source_kind,40)||'html_index';
    adapter=clean(input?.adapter,40)||'generic';country=countryCode(input?.country_code);
    currency=clean(input?.currency_code,3)||MARKET_DEFAULTS[country]?.currency||'AOA';
  }catch{return fail(env,400,'invalid_fields','Source fields are invalid.')}
  if(!name||!url||!isSafeDiscoveryUrl(url)||!KINDS.has(kind)||!ADAPTERS.has(adapter))return fail(env,400,'invalid_fields','name, source_url, source_kind and adapter are invalid.');
  const id=clean(input?.id,120)||'opp_source_'+(await sha(url)).slice(0,18);
  const active=country==='AO'&&input?.active!==false?1:0,priority=Math.max(1,Math.min(100,Number(input?.priority)||50));
  const interval=Math.max(15,Math.min(1440,Number(input?.scan_interval_minutes)||60));
  await env.SOURCE_AO_DB.prepare(`
    INSERT INTO opportunity_sources(id,name,source_url,source_kind,country_code,currency_code,adapter,active,priority,scan_interval_minutes)
    VALUES(?,?,?,?,?,?,?,?,?,?)
    ON CONFLICT(source_url) DO UPDATE SET name=excluded.name,source_kind=excluded.source_kind,
      country_code=excluded.country_code,currency_code=excluded.currency_code,adapter=excluded.adapter,
      active=excluded.active,priority=excluded.priority,scan_interval_minutes=excluded.scan_interval_minutes,
      updated_at=CURRENT_TIMESTAMP
  `).bind(id,name,url,kind,country,currency,adapter,active,priority,interval).run();
  return json(env,{ok:true,id},201);
}

export async function runOpportunityScanResponse(request,env){
  if(!isAdmin(request,env))return fail(env,401,'unauthorized','Admin authorization required.');
  let limitSources=2,sourceId='';
  try{
    if((request.headers.get('content-type')||'').includes('application/json')){
      const b=await request.json();
      if(b?.limit_sources!=null)limitSources=Number(b.limit_sources);
      if(b?.source_id!=null)sourceId=clean(b.source_id,120);
    }
  }catch{}
  return json(env,{ok:true,...await scanOpportunitySources(env,{limitSources,sourceId})});
}

export async function listOpportunityCandidates(request,env){
  if(!isAdmin(request,env))return fail(env,401,'unauthorized','Admin authorization required.');
  const url=new URL(request.url),status=clean(url.searchParams.get('status'),30)||'pending';
  const sourceId=clean(url.searchParams.get('source_id'),120);
  const limit=Math.max(1,Math.min(100,Number(url.searchParams.get('limit'))||50));
  if(!new Set(['pending','reviewed','rejected','promoted','duplicate','all']).has(status))return fail(env,400,'invalid_status','Unsupported candidate status.');
  const filters=[],values=[];
  if(status!=='all'){filters.push('c.status=?');values.push(status);}
  if(sourceId){filters.push('c.source_id=?');values.push(sourceId);}
  values.push(limit);
  const sql='SELECT c.*,s.name source_name FROM opportunity_candidates c LEFT JOIN opportunity_sources s ON s.id=c.source_id'
    +(filters.length?' WHERE '+filters.join(' AND '):'')
    +' ORDER BY c.fit_score DESC,c.discovered_at DESC LIMIT ?';
  const rows=await env.SOURCE_AO_DB.prepare(sql).bind(...values).all();
  return json(env,{ok:true,candidates:(rows.results||[]).map(r=>({...r,fit_tags:parse(r.fit_tags_json,[])}))});
}

export async function reviewOpportunityCandidate(request,env,id){
  if(!isAdmin(request,env))return fail(env,401,'unauthorized','Admin authorization required.');
  const c=await env.SOURCE_AO_DB.prepare('SELECT * FROM opportunity_candidates WHERE id=?').bind(id).first();
  if(!c)return fail(env,404,'candidate_not_found','Opportunity candidate not found.');
  let input;try{input=await request.json()}catch{return fail(env,400,'invalid_json','A JSON body is required.')}
  const action=String(input?.action||'').trim(),reviewer=clean(input?.reviewed_by,120)||'HMATIAS review desk';
  if(!['pending','reviewed'].includes(c.status))return fail(env,409,'candidate_not_reviewable','Candidate has already been resolved.');
  if(action==='reject'){
    await env.SOURCE_AO_DB.prepare("UPDATE opportunity_candidates SET status='rejected',reviewed_at=?,reviewed_by=? WHERE id=?")
      .bind(now(),reviewer,id).run();
    return json(env,{ok:true,status:'rejected'});
  }
  if(action!=='promote')return fail(env,400,'invalid_action','Use promote or reject.');
  const title=clean(input?.title,260)||c.title,issuer=clean(input?.issuer,220)||c.issuer;
  const location=clean(input?.location,180)||c.location||MARKET_DEFAULTS[countryCode(c.country_code)]?.location||'Angola',sourceUrl=clean(input?.source_url,1200)||c.source_url;
  const country=countryCode(input?.country_code||c.country_code),currency=clean(input?.currency_code,3)||c.currency_code||MARKET_DEFAULTS[country]?.currency||'AOA';
  const reference=clean(input?.reference,120)||c.reference,deadline=date(input?.deadline)||c.deadline;
  const published=date(input?.published_at)||c.published_at,type=TYPES.has(input?.type)?input.type:c.opportunity_type;
  const sector=clean(input?.sector,120)||c.sector,scope=clean(input?.scope_summary,1200)||c.scope_summary;
  const intelligence=buildOpportunityIntelligence({...c,title,issuer,location,reference,deadline,published_at:published,source_url:sourceUrl,sector,scope_summary:scope,type,opportunity_type:type,fit_tags:parse(c.fit_tags_json,[])});
  const sourceFit=clean(input?.source_fit,1200)||`SOURCE Intelligence · Fit ${intelligence.fit_score}/100 · Confidence ${intelligence.confidence_score}/100 · ${intelligence.recommended_action_label}. Human review completed before public promotion.`;
  if(!title||!issuer||!location||!sourceUrl||!isSafeDiscoveryUrl(sourceUrl)||!deadline)return fail(env,400,'promotion_incomplete','Promotion requires title, issuer, location, source URL and deadline.');
  if(new Date(deadline).getTime()<=Date.now())return fail(env,400,'deadline_expired','Cannot promote an expired opportunity.');
  const opp=c.promoted_opportunity_id||'opp_auto_'+c.dedupe_key.slice(0,22);
  await env.SOURCE_AO_DB.prepare(`
    INSERT INTO opportunities(
      id,title,type,sector,location,country_code,currency_code,issuer,reference,published_at,deadline,status,source_url,
      source_checked_at,scope_summary,source_fit,fit_score,fit_tags_json,discovery_source_id
    ) VALUES(?,?,?,?,?,?,?,?,?,?,?,'active',?,?,?,?,?,?,?)
    ON CONFLICT(id) DO UPDATE SET title=excluded.title,type=excluded.type,sector=excluded.sector,
      location=excluded.location,country_code=excluded.country_code,currency_code=excluded.currency_code,
      issuer=excluded.issuer,reference=excluded.reference,
      published_at=excluded.published_at,deadline=excluded.deadline,status='active',
      source_url=excluded.source_url,source_checked_at=excluded.source_checked_at,
      scope_summary=excluded.scope_summary,source_fit=excluded.source_fit,fit_score=excluded.fit_score,
      fit_tags_json=excluded.fit_tags_json,discovery_source_id=excluded.discovery_source_id,
      updated_at=CURRENT_TIMESTAMP
  `).bind(opp,title,type||'tender',sector||'general',location,country,currency,issuer,reference,published,deadline,
    sourceUrl,c.source_checked_at||now(),scope,sourceFit,intelligence.fit_score,c.fit_tags_json||'[]',c.source_id).run();
  await env.SOURCE_AO_DB.prepare(
    "UPDATE opportunity_candidates SET status='promoted',reviewed_at=?,reviewed_by=?,promoted_opportunity_id=? WHERE id=?"
  ).bind(now(),reviewer,opp,id).run();
  return json(env,{ok:true,status:'promoted',opportunity_id:opp,intelligence});
}
