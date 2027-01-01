import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFile} from 'node:fs/promises';

const clientSource=await readFile(new URL('../../api-client.js',import.meta.url),'utf8');
const publicCatalogue={
  version:'test-1',
  updated_at:'2026-12-01',
  items:[{
    id:'item-weka-ts40',
    name:'WEKA TS40',
    name_pt:'Serra diamantada manual WEKA TS40',
    category:'tools-equipment',
    subcategory:'saws',
    specification:'Diamond saw, 3 700 W.',
    specification_pt:'Serra diamantada manual, 3 700 W.',
    aliases:['serra diamantada','WEKA'],
    keywords:['concrete cutting']
  }],
  taxonomy:[{id:'tools-equipment',name_en:'Tools and equipment',name_pt:'Ferramentas e equipamentos'}]
};

function createClient(environment='staging'){
  const calls=[];
  const window={SOURCE_AO_RUNTIME:{
    environment,
    apiBase:'https://source-ao-api-staging.matias500-mhf.workers.dev',
    catalogUrl:'/api/source-ao/catalog.json',
    language:'pt-AO'
  }};
  const fetch=async input=>{
    const url=String(input);
    calls.push(url);
    if(url.startsWith(window.SOURCE_AO_RUNTIME.apiBase)){
      return new Response(JSON.stringify({ok:false,error:{code:'temporarily_unavailable'}}),{
        status:503,headers:{'content-type':'application/json'}
      });
    }
    if(url==='/api/source-ao/catalog.json'){
      return new Response(JSON.stringify(publicCatalogue),{
        status:200,headers:{'content-type':'application/json'}
      });
    }
    throw new Error('Unexpected URL in fallback test: '+url);
  };
  vm.runInNewContext(clientSource,{
    window,fetch,AbortController,setTimeout,clearTimeout,URLSearchParams,console
  });
  return {api:window.SourceAOAPI,calls};
}

test('staging catalog and search fall back to the curated public snapshot when the API is unavailable',async()=>{
  const {api,calls}=createClient('staging');
  const catalogue=await api.catalogue();
  assert.equal(catalogue.source,'staging-static-fallback');
  assert.equal(catalogue.items[0].id,'item-weka-ts40');
  assert.equal(catalogue.taxonomy[0].id,'tools-equipment');

  const search=await api.search('WEKA TS40','Luanda');
  assert.equal(search.source,'staging-static-fallback');
  assert.equal(search.results.length,1);
  assert.equal(search.results[0].id,'item-weka-ts40');
  assert.equal(search.results[0].status,'discovered');
  assert.equal(search.results[0].specification,'Serra diamantada manual, 3 700 W.');
  assert.ok(calls.some(url=>url.includes('/api/catalog')));
  assert.ok(calls.some(url=>url.includes('/api/search?')));
  assert.equal(calls.filter(url=>url==='/api/source-ao/catalog.json').length,1);
});

test('production never falls back to the staging snapshot when the live API fails',async()=>{
  const {api,calls}=createClient('production');
  await assert.rejects(api.catalogue(),/HTTP 503/);
  assert.equal(calls.includes('/api/source-ao/catalog.json'),false);
});
