import test from 'node:test';
import assert from 'node:assert/strict';
import {
  normalizeOpportunityTitle,
  classifyOpportunityText,
  extractReference,
  extractDeadline,
  extractOpportunityLinks,
  extractCpbnBidLinks,
  extractAfdbAngolaLinks,
  extractUngmNoticeLinks,
  normalizeCpbnBidPage,
  normalizeAfdbAngolaPage,
  normalizeUngmNoticePage,
  normalizeWorldBankNotice,
  normalizeOcdsRelease,
  parseSncpAngolaDate,
  buildSncpAngolaRequestBody,
  buildSncpScanPagePlan,
  normalizeSncpAngolaNotice,
  scanOpportunitySources,
  listOpportunityCandidates,
  buildSourceFetchUrl
} from '../src/opportunity-pipeline.js';

test('HMATIAS opportunity classifier prioritizes directly relevant work',()=>{
  const clean=classifyOpportunityText('Aquisição de produtos de limpeza e higiene para edifícios');
  assert.equal(clean.type,'supply-request');
  assert.equal(clean.sector,'cleaning-supplies');
  assert.ok(clean.fit_score>=50);
  assert.ok(clean.fit_tags.includes('hmatias-clean'));
  const maintenance=classifyOpportunityText('Manutenção e reparação das instalações eléctricas e ar condicionado');
  assert.equal(maintenance.type,'maintenance');
  assert.ok(maintenance.fit_tags.includes('facilities'));
  const plumbing=classifyOpportunityText('Serviços de canalização e hidráulica predial');
  assert.equal(plumbing.sector,'technical-maintenance');
  assert.ok(plumbing.fit_score>=50);
  assert.ok(plumbing.fit_tags.includes('technical-services'));
});

test('opportunity reference and deadline extraction use traceable page text',()=>{
  assert.equal(extractReference('Referência: 196W3/UCP/26'),'196W3/UCP/26');
  const deadline=extractDeadline('Prazo de submissão: 09/10/2026',Date.UTC(2026,8,26));
  assert.match(deadline,/2026-10-09/);
});

test('English closing dates from Namibia retain the local UTC+2 deadline',()=>{
  const deadline=extractDeadline('Closing Date and Time: 8th October, 2026 11:00',Date.UTC(2026,8,26),'+02:00');
  assert.equal(deadline,'2026-10-08T09:00:00.000Z');
});

test('South Africa OCDS releases become ZA/ZAR candidates',()=>{
  const source={name:'South Africa National Treasury — eTenders OCDS',source_url:'https://ocds-api.etenders.gov.za/api/OCDSReleases',country_code:'ZA',currency_code:'ZAR',adapter:'ocds_etenders_za'};
  const candidate=normalizeOcdsRelease({
    ocid:'ocds-9t57fa-999999',
    date:'2026-09-25T08:00:00Z',
    buyer:{name:'Public Works'},
    tender:{id:'PW-01-2026',title:'Facilities maintenance services',status:'active',tenderPeriod:{endDate:'2026-10-15T11:00:00+02:00'}}
  },source,Date.UTC(2026,8,26));
  assert.equal(candidate.country_code,'ZA');
  assert.equal(candidate.currency_code,'ZAR');
  assert.equal(candidate.reference,'PW-01-2026');
  assert.match(candidate.source_url,/ocds-9t57fa-999999/);
});

test('South Africa adapter builds a rolling seven-day OCDS query',()=>{
  const url=buildSourceFetchUrl({adapter:'ocds_etenders_za',source_url:'https://ocds-api.etenders.gov.za/api/OCDSReleases'},Date.UTC(2026,8,26));
  assert.match(url,/dateFrom=2026-09-19/);
  assert.match(url,/dateTo=2026-09-26/);
  assert.match(url,/PageNumber=1/);
});

test('opportunity link discovery keeps procurement-like links only',()=>{
  const html='<a href="/procedimentos/aquisicao-limpeza">Aquisição de produtos de limpeza</a><a href="/sobre">Sobre nós</a><a href="https://example.com/rfq/123">RFQ manutenção</a>';
  const links=extractOpportunityLinks(html,'https://compras.example.ao/');
  assert.equal(links.length,2);
  assert.ok(links.every(x=>x.url.startsWith('https://')));
});

test('opportunity link discovery includes plumbing, facilities and technical works',()=>{
  const html=[
    '<a href="/servicos/canalizacao">Serviços de canalização predial</a>',
    '<a href="/facilities/gestao">Facilities para edifícios</a>',
    '<a href="/infraestrutura/hidraulica">Infraestrutura hidráulica</a>',
    '<a href="/institucional">Institucional</a>'
  ].join('');
  const links=extractOpportunityLinks(html,'https://compras.example.ao/');
  assert.equal(links.length,3);
  assert.ok(links.some(x=>/canalizacao/.test(x.url)));
  assert.ok(links.some(x=>/facilities/.test(x.url)));
  assert.ok(links.some(x=>/hidraulica/.test(x.url)));
});

test('title normalization removes generic procurement noise',()=>{
  assert.equal(normalizeOpportunityTitle('Concurso Público Angola — Reabilitação de Edifício'),'reabilitacao de edificio');
});

test('Namibia CPBN adapter discovers bid detail links even when anchor text is generic',()=>{
  const html='<h4>Provision of landscaping and garden services: NCS/OAB/CPBN-05/2026</h4><a href="/index/bid/120">More Details</a><h4>Supply and delivery of vehicles: G/ONB/CPBN-11/2026</h4><a href="/index/bid/121">More Details</a><a href="/index/external/8">Awards</a>';
  const links=extractCpbnBidLinks(html,'https://www.cpbn.com.na/index/external/2');
  assert.equal(links.length,2);
  assert.equal(links[0].url,'https://www.cpbn.com.na/index/bid/120');
  assert.match(links[0].label,/landscaping/i);
});

test('Namibia CPBN bid detail page becomes a structured NA/NAD candidate',()=>{
  const source={name:'Central Procurement Board of Namibia — Open Bids',source_url:'https://www.cpbn.com.na/index/external/2',country_code:'NA',currency_code:'NAD',adapter:'cpbn_namibia'};
  const html='<h1>Bid Details</h1><div>Category: Works</div><div>Institution: University of Namibia</div><div>Description of the Bid: Procurement for the Provision of Landscaping and Garden Services for a Period of Three (3) Years.</div><div>Procurement Reference Number: NCS/OAB/CPBN-05/2026</div><div>Bid Document Price: N$300.00</div><div>Address for the Collection & Submission of Documents: CPBN, Windhoek, Namibia</div><div>Date of Issue: 4th September, 2026</div><div>Closing Date and Time: 8th October, 2026 11:00</div><div>Non-compulsory Pre-Bid Meeting/Site Visit: 25 September 2026 at 10H00, Windhoek</div><h3>Documents</h3>';
  const candidate=normalizeCpbnBidPage(html,'https://www.cpbn.com.na/index/bid/120',source,Date.UTC(2026,8,27));
  assert.equal(candidate.country_code,'NA');
  assert.equal(candidate.currency_code,'NAD');
  assert.equal(candidate.issuer,'University of Namibia');
  assert.equal(candidate.reference,'NCS/OAB/CPBN-05/2026');
  assert.equal(candidate.deadline,'2026-10-08T09:00:00.000Z');
  assert.match(candidate.scope_summary,/N\$300\.00/);
  assert.match(candidate.scope_summary,/Pre-bid\/site visit/i);
});


test('World Bank Angola adapter builds an official country/deadline query',()=>{
  const url=buildSourceFetchUrl({adapter:'world_bank_angola',source_url:'https://search.worldbank.org/api/v2/procnotices'},Date.UTC(2026,8,28));
  assert.match(url,/project_ctry_name=Angola/);
  assert.match(url,/deadline_strdate=2026-09-28/);
  assert.match(url,/rows=100/);
});

test('World Bank notice becomes an AO candidate and rejects other countries',()=>{
  const source={name:'World Bank — Angola Procurement Notices',source_url:'https://search.worldbank.org/api/v2/procnotices',country_code:'AO',currency_code:'AOA',adapter:'world_bank_angola'};
  const candidate=normalizeWorldBankNotice({
    id:'OP00470001',project_ctry_name:'Angola',project_name:'Water Sector Institutional Development Project',
    notice_type:'Invitation for Bids',notice_title:'Rehabilitation of water supply infrastructure',
    procurement_reference:'AO-WATER-001',noticedate:'27-Sep-2026',submission_deadline_date:'2026-10-20T23:59:00Z',
    notice_text:'Works include rehabilitation, plumbing and hydraulic systems.'
  },source,Date.UTC(2026,8,28));
  assert.equal(candidate.country_code,'AO');
  assert.equal(candidate.reference,'AO-WATER-001');
  assert.match(candidate.source_url,/OP00470001/);
  assert.ok(candidate.fit_tags.includes('construction')||candidate.fit_tags.includes('technical-services'));
  assert.equal(normalizeWorldBankNotice({...candidate,project_ctry_name:'Kenya'},source,Date.UTC(2026,8,28)),null);
});

test('AfDB Angola discovery keeps only relevant Angola procurement links',()=>{
  const html=[
    '<a href="/notice/1">SPN - Angola - Rehabilitation of IDA Offices in Saurimo</a>',
    '<a href="/notice/2">SPN - Kenya - Construction of offices</a>',
    '<a href="/notice/3">SPN - Angola - Consulting services for policy review</a>'
  ].join('');
  const links=extractAfdbAngolaLinks(html,'https://www.afdb.org/en/');
  assert.equal(links.length,1);
  assert.match(links[0].label,/Rehabilitation/i);
});

test('AfDB Angola detail page is normalized only when Angola is evidenced',()=>{
  const source={name:'African Development Bank — Angola SPN',source_url:'https://www.afdb.org/en/documents/category/specific-procurement-notices',country_code:'AO',currency_code:'AOA',adapter:'afdb_angola'};
  const html='<title>SPN - Angola - Construction of EDA Office</title><h1>SPN - Angola - Construction of EDA Office</h1><p>Reference: ERAVCDP/W/02</p><p>Closing date: 20 October 2026</p><p>Construction and rehabilitation works in Angola.</p>';
  const candidate=normalizeAfdbAngolaPage(html,'https://www.afdb.org/en/documents/example',source,Date.UTC(2026,8,28));
  assert.equal(candidate.country_code,'AO');
  assert.equal(candidate.reference,'ERAVCDP/W/02');
  assert.match(candidate.deadline,/2026-10-20/);
  assert.equal(normalizeAfdbAngolaPage(html.replaceAll('Angola','Zambia'),'https://www.afdb.org/en/documents/example',source,Date.UTC(2026,8,28)),null);
});

test('UNGM detail parser is ready but requires explicit Angola beneficiary evidence',()=>{
  const source={name:'UNGM — Angola',source_url:'https://www.ungm.org/Public/Notice',country_code:'AO',currency_code:'AOA',adapter:'ungm_angola'};
  const html='<title>Construction services in Luanda</title><p>Reference: UNDP-AGO-00200</p><p>Beneficiary countries or territories: Angola</p><p>Deadline on: 30-Oct-2026 17:00</p><p>Facilities maintenance and plumbing.</p>';
  const candidate=normalizeUngmNoticePage(html,'https://www.ungm.org/Public/Notice/999999',source,Date.UTC(2026,8,28));
  assert.equal(candidate.country_code,'AO');
  assert.equal(candidate.reference,'UNDP-AGO-00200');
  assert.match(candidate.deadline,/2026-10-30/);
  assert.equal(normalizeUngmNoticePage(html.replace('Angola','Namibia'),'https://www.ungm.org/Public/Notice/999999',source,Date.UTC(2026,8,28)),null);
});

test('UNGM link discovery accepts only notice detail URLs',()=>{
  const html='<a href="/Public/Notice/312134">Angola RFP</a><a href="/Public/Notice">Search</a><a href="/Account/Login">Login</a>';
  const links=extractUngmNoticeLinks(html,'https://www.ungm.org/');
  assert.equal(links.length,1);
  assert.match(links[0].url,/312134/);
});


const sncpSource={
  id:'sncp-public-procurement',
  name:'SNCP — Portal de Compras Públicas de Angola',
  source_url:'https://compraspublicas.minfin.gov.ao/ComprasPublicas/servicos/anunciopublico/listar',
  source_kind:'json_feed',country_code:'AO',currency_code:'AOA',adapter:'sncp_angola',
  scan_interval_minutes:15,last_checked_at:null
};

test('SNCP Angola parses its local date/time as Africa/Luanda and keeps a date-only deadline open to end of day',()=>{
  assert.equal(parseSncpAngolaDate('22/12/2026 14:00:00'),'2026-12-22T13:00:00.000Z');
  assert.equal(parseSncpAngolaDate('23/12/2026',{endOfDay:true}),'2026-12-23T22:59:59.000Z');
});

test('SNCP Angola request follows the public read-only listing contract, prioritizes recent publications and is bounded',()=>{
  const body=buildSncpAngolaRequestBody({page:2,pageSize:500,nowMs:Date.UTC(2026,11,22,18),lookbackDays:90});
  assert.equal(body.paginaAtual,2);
  assert.equal(body.itensPorPagina,100);
  assert.equal(body.nuReferencia,null);
  assert.equal(body.situacao,null);
  assert.equal(body.dtPublicacaoInicio,'23/09/2026');
  assert.equal(body.dtPublicacaoFim,'22/12/2026');
  assert.equal(body.ivOrder,'5 desc');
});


test('SNCP scan plan refreshes the newest page and rotates through older pages without repeats',()=>{
  assert.deepEqual(buildSncpScanPagePlan({nextPage:2,totalPages:100}),{pages:[1,2,3],nextPage:4});
  assert.deepEqual(buildSncpScanPagePlan({nextPage:99,totalPages:100}),{pages:[1,99,100],nextPage:2});
  assert.deepEqual(buildSncpScanPagePlan({nextPage:2,totalPages:3}),{pages:[1,2,3],nextPage:2});
  assert.deepEqual(buildSncpScanPagePlan({nextPage:9,totalPages:1}),{pages:[1],nextPage:2});
});

test('official SNCP notice maps to a candidate with an original public document link and no contact details',()=>{
  const row={
    numeroPcp:'202628513',codigo:'27065',cdAnuncioSncp:28513,flOrigem:'M',
    epc:'AGÊNCIA PÚBLICA DE TESTE',tipoProcedimento:'Contratação Simplificada',
    tipoContrato:'Aquisição de Consumíveis',descricao:'Aquisição de materiais e consumíveis para manutenção de instalações',
    referenciaDoc:'Procedimento de aquisição pública',publicacao:'22/12/2026',
    dtContadorFim:'21/02/2027 23:59:59',situacaoPcp:'Publicado',
    provinciaExecucao:'LUANDA',dsCriterioAdjudicacao:'Preço mais baixo',
    email:'private-contact@example.invalid',telefone:'+244 900 000 000'
  };
  const candidate=normalizeSncpAngolaNotice(row,sncpSource,Date.parse('2026-12-22T12:00:00Z'));
  assert.ok(candidate);
  assert.equal(candidate.country_code,'AO');
  assert.equal(candidate.currency_code,'AOA');
  assert.equal(candidate.reference,'202628513');
  assert.equal(candidate.issuer,'AGÊNCIA PÚBLICA DE TESTE');
  assert.match(candidate.deadline,/2027-02-21T22:59:59\.000Z/);
  assert.match(candidate.source_url,/AnuncioPdfServlet\?cdAnuncioSncp=28513/);
  assert.match(candidate.scope_summary,/Contratação Simplificada/);
  assert.match(candidate.scope_summary,/LUANDA/);
  assert.doesNotMatch(candidate.scope_summary,/private-contact|900 000 000/);
  assert.doesNotMatch(candidate.evidence_excerpt,/private-contact|900 000 000/);
});

test('official SNCP electronic-procedure notices link to the matching public procedure mirror',()=>{
  const candidate=normalizeSncpAngolaNotice({
    numeroPcp:'PDE/TESTE/2026',codigo:'1369',flOrigem:'E',epc:'Administração Municipal de Teste',
    descricao:'Aquisição de equipamento técnico',tipoProcedimento:'Dinâmico Electrónico',
    tipoContrato:'Aquisição de Bens Móveis',publicacao:'22/12/2026',
    dtContadorFim:'23/12/2026 14:00:00',situacaoPcp:'Publicado',provinciaExecucao:'CABINDA'
  },sncpSource,Date.parse('2026-12-22T12:00:00Z'));
  assert.ok(candidate);
  assert.match(candidate.source_url,/EspelhoProcedimentoEletronicoServlet\?inCdConcursoPublico=1369/);
  assert.equal(candidate.deadline,'2026-12-23T13:00:00.000Z');
});

test('SNCP expired or cancelled notices are not admitted to the live opportunity queue',()=>{
  const expired={numeroPcp:'OLD/2026',codigo:'1',flOrigem:'E',descricao:'Aquisição de material',publicacao:'01/11/2026',dtContadorFim:'02/11/2026 12:00:00',situacaoPcp:'Publicado'};
  const cancelled={...expired,numeroPcp:'CANCEL/2026',dtContadorFim:'23/12/2026 12:00:00',situacaoPcp:'Cancelado'};
  const clock=Date.parse('2026-12-22T12:00:00Z');
  assert.equal(normalizeSncpAngolaNotice(expired,sncpSource,clock),null);
  assert.equal(normalizeSncpAngolaNotice(cancelled,sncpSource,clock),null);
});

test('SNCP scanner refreshes page one, rotates through older notices and persists candidates plus cursor',async t=>{
  const previousFetch=globalThis.fetch;
  t.after(()=>{globalThis.fetch=previousFetch});
  const requestPages=[];
  let emptyPageOneResponses=1;
  let requestUrl=null,requestMethod=null,requestHeaders=null;
  globalThis.fetch=async(url,init)=>{
    requestUrl=String(url);requestMethod=init?.method;requestHeaders=init?.headers;
    const requestBody=JSON.parse(init?.body||'{}');
    requestPages.push(requestBody.paginaAtual);
    const page=requestBody.paginaAtual;
    if(page===1&&emptyPageOneResponses>0){
      emptyPageOneResponses--;
      return new Response('',{status:200,headers:{'content-type':'text/plain; charset=UTF-8'}});
    }
    return new Response(String.fromCharCode(0xFEFF)+JSON.stringify({
      codigoRetorno:200,
      objetoRetorno:{data:{totalRegistros:151,lista:[{
        numeroPcp:'2027/TESTE/'+String(page).padStart(3,'0'),codigo:String(27065+page),
        cdAnuncioSncp:28500+page,flOrigem:'M',
        epc:'Entidade Pública de Teste',tipoProcedimento:'Contratação Simplificada',
        tipoContrato:'Aquisição de Consumíveis',descricao:'Aquisição de materiais técnicos para manutenção',
        publicacao:'22/12/2026',dtContadorFim:'21/02/2027 23:59:59',
        situacaoPcp:'Publicado',provinciaExecucao:'LUANDA'
      }]}}
    }),{status:200,headers:{'content-type':'application/json'}});
  };
  const statements=[];
  const env={SOURCE_AO_DB:{
    prepare(sql){
      const call={sql,values:[]};
      return {
        bind(...values){call.values=values;return this;},
        async all(){return sql.includes('SELECT * FROM opportunity_sources')?{results:[sncpSource]}:{results:[]};},
        async first(){return null;},
        async run(){statements.push(call);return {success:true};}
      };
    }
  }};
  const result=await scanOpportunitySources(env,{limitSources:1});
  assert.equal(requestUrl,sncpSource.source_url);
  assert.equal(requestMethod,'POST');
  assert.equal(requestHeaders.origin,'https://compraspublicas.minfin.gov.ao');
  assert.equal(requestHeaders.referer,'https://compraspublicas.minfin.gov.ao/ComprasPublicas/');
  assert.deepEqual(requestPages,[1,1,2,3],'an empty SNCP response must be retried once before scanning the next page');
  assert.equal(emptyPageOneResponses,0);
  assert.equal(result.sources_processed,1);
  assert.equal(result.results[0].status,'completed');
  assert.equal(result.results[0].pages_scanned,3);
  assert.equal(result.results[0].next_page,4);
  assert.equal(result.results[0].total_records,151);
  assert.equal(result.results[0].candidates_seen,3);
  assert.equal(statements.filter(x=>x.sql.includes('INSERT INTO opportunity_candidates')).length,3);
  assert.ok(statements.some(x=>x.sql.includes('UPDATE opportunity_sources SET last_checked_at')));
  const cursorWrite=statements.find(x=>x.sql.includes('UPDATE opportunity_sources SET scan_cursor_json=? WHERE id=?'));
  assert.ok(cursorWrite,'SNCP page cursor must be persisted in D1');
  const cursor=JSON.parse(cursorWrite.values[0]);
  assert.equal(cursor.next_page,4);
  assert.equal(cursor.total_pages,4);
  assert.equal(cursor.lookback_days,90);
  assert.equal(cursorWrite.values[1],sncpSource.id);
});



test('targeted opportunity scan selects the requested active Angola source even when its interval is not due',async t=>{
  const previousFetch=globalThis.fetch;
  t.after(()=>{globalThis.fetch=previousFetch});
  globalThis.fetch=async()=>new Response(JSON.stringify({
    codigoRetorno:200,
    objetoRetorno:{data:{totalRegistros:0,lista:[]}}
  }),{status:200,headers:{'content-type':'application/json'}});
  const statements=[];
  const env={SOURCE_AO_DB:{
    prepare(sql){
      const call={sql,values:[]};statements.push(call);
      return {
        bind(...values){call.values=values;return this;},
        async first(){return sncpSource;},
        async all(){return {results:[]};},
        async run(){return {success:true};}
      };
    }
  }};
  const result=await scanOpportunitySources(env,{limitSources:1,sourceId:sncpSource.id});
  assert.equal(result.sources_processed,1);
  assert.equal(result.results[0].source_id,sncpSource.id);
  assert.equal(result.results[0].status,'completed');
  const selection=statements.find(x=>x.sql.includes('WHERE id=? AND active=1'));
  assert.ok(selection,'Targeted scan must select the requested active Angola source directly');
  assert.deepEqual(selection.values,[sncpSource.id]);
});

test('admin candidate listing supports a source filter for staging persistence verification',async()=>{
  let sql='',values=[];
  const env={
    ADMIN_API_TOKEN:'test-admin-token',
    SOURCE_AO_DB:{
      prepare(statement){
        sql=statement;
        return {
          bind(...params){values=params;return this;},
          async all(){return {results:[]};}
        };
      }
    }
  };
  const request=new Request('https://source-ao.example.test/api/admin/opportunity-pipeline/candidates?status=all&source_id=sncp-public-procurement&limit=25',{
    headers:{authorization:'Bearer test-admin-token'}
  });
  const response=await listOpportunityCandidates(request,env);
  const payload=await response.json();
  assert.equal(response.status,200);
  assert.equal(payload.ok,true);
  assert.match(sql,/WHERE c\.source_id=\?/);
  assert.match(sql,/ORDER BY c\.fit_score DESC,c\.discovered_at DESC LIMIT \?/);
  assert.deepEqual(values,['sncp-public-procurement',25]);
});
