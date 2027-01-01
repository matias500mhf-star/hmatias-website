import test from 'node:test';
import assert from 'node:assert/strict';
import {listPublicCommercialPartners,scoreCommercialPartner,upsertCommercialPartner} from '../src/partner-network.js';

const partner=(overrides={})=>({
  id:'partner-test',
  name:'Partner Test',
  country_code:'AO',
  partner_type:'subcontractor',
  relationship_stage:'approved',
  capabilities:['drywall','painting','interior-finishes'],
  sectors:['construction','interiors'],
  ...overrides
});

test('construction opportunity matches relevant subcontractor capabilities',()=>{
  const result=scoreCommercialPartner({
    title:'Reabilitação e pintura de edifício',
    sector:'construction',
    type:'tender',
    country_code:'AO',
    scope_summary:'Civil works, painting and interior finishes.'
  },partner());
  assert.ok(result.score>=60);
  assert.ok(result.matched_capabilities.includes('painting'));
  assert.ok(result.reasons.includes('same-market'));
});

test('cleaning opportunity prioritizes cleaning service provider',()=>{
  const result=scoreCommercialPartner({
    title:'Serviços de limpeza e higienização',
    sector:'facilities',
    type:'maintenance',
    country_code:'AO'
  },partner({
    partner_type:'service_provider',
    capabilities:['cleaning','hygiene','facility-cleaning'],
    sectors:['facilities']
  }));
  assert.ok(result.score>=70);
  assert.ok(result.reasons.includes('cleaning'));
  assert.ok(result.reasons.includes('execution'));
});

test('cross-border opportunity records review signal instead of pretending local eligibility',()=>{
  const result=scoreCommercialPartner({
    title:'Supply of PPE',
    sector:'supply-procurement',
    type:'supply-request',
    country_code:'NA'
  },partner({
    partner_type:'supplier',
    capabilities:['ppe','epi','equipment'],
    sectors:['supply-procurement']
  }));
  assert.ok(result.score>=40);
  assert.ok(result.reasons.includes('cross-border-review'));
  assert.ok(!result.reasons.includes('same-market'));
});

test('unrelated partner remains below match threshold baseline',()=>{
  const result=scoreCommercialPartner({
    title:'Payroll outsourcing services',
    sector:'human-resources',
    type:'tender',
    country_code:'AO'
  },partner());
  assert.ok(result.score<30);
});


test('public directory exposes only approved partner fields and exact allowlisted CORS',async()=>{
  const origin='https://hmatias-experiment-preview.onrender.com';
  let sqlSeen='';
  const env={
    PUBLIC_ORIGIN:'https://comercialhmatiasps.com',
    SOURCE_AO_ENV:'staging',
    SOURCE_AO_STAGING_ADDITIONAL_ORIGINS:origin,
    SOURCE_AO_DB:{
      prepare(sql){
        sqlSeen=sql;
        return {all:async()=>({results:[{
          name:'Verified Export Manufacturer',
          country_code:'CN',
          partner_type:'supplier',
          locality:'Guangdong',
          website:'https://example.cn/',
          capabilities_json:'["manufacturer-exporter","oem-odm"]',
          sectors_json:'["industrial-supply"]',
          email:'private@example.cn',
          phone:'+8600000000',
          whatsapp:'+8600000000',
          source_note:'internal screening note',
          commercial_priority:1,
          next_action:'Negotiate protected account',
          next_action_due:'2027-01-15'
        }]})};
      }
    }
  };
  const response=await listPublicCommercialPartners(new Request('https://api.example/api/partners',{
    headers:{Origin:origin}
  }),env);
  assert.equal(response.status,200);
  assert.equal(response.headers.get('access-control-allow-origin'),origin);
  assert.equal(response.headers.get('cache-control'),'no-store');
  assert.ok(sqlSeen.includes("relationship_stage IN ('approved','active')"));
  assert.doesNotMatch(sqlSeen,/email|phone|whatsapp|source_note|next_action|commercial_priority/i);
  const body=await response.json();
  assert.equal(body.count,1);
  assert.equal(body.partners[0].name,'Verified Export Manufacturer');
  assert.equal(body.partners[0].country_code,'CN');
  assert.deepEqual(body.partners[0].capabilities,['manufacturer-exporter','oem-odm']);
  for(const key of ['email','phone','whatsapp','source_note','commercial_priority','next_action','next_action_due','relationship_stage']){
    assert.equal(Object.hasOwn(body.partners[0],key),false,'Public partner response must not expose '+key);
  }
});

test('public directory rejects an unlisted origin without querying D1',async()=>{
  let queried=false;
  const env={
    PUBLIC_ORIGIN:'https://comercialhmatiasps.com',
    SOURCE_AO_ENV:'staging',
    SOURCE_AO_STAGING_ADDITIONAL_ORIGINS:'https://hmatias-experiment-preview.onrender.com',
    SOURCE_AO_DB:{prepare(){queried=true;throw new Error('D1 must not be queried for an unlisted origin');}}
  };
  const response=await listPublicCommercialPartners(new Request('https://api.example/api/partners',{
    headers:{Origin:'https://unlisted-preview.invalid'}
  }),env);
  assert.equal(response.status,403);
  assert.equal(response.headers.get('access-control-allow-origin'),null);
  assert.equal(queried,false);
});


test('commercial partner approval supports China and India',async()=>{
  for(const country of ['CN','IN']){
    let insertedArgs=null;
    const env={
      PUBLIC_ORIGIN:'https://comercialhmatiasps.com',
      ADMIN_API_TOKEN:'synthetic-admin-token',
      SOURCE_AO_DB:{
        prepare(sql){
          return {
            bind(...args){
              if(sql.includes('INSERT INTO commercial_partners')){
                insertedArgs=args;
                return {run:async()=>({success:true})};
              }
              if(sql.includes('SELECT * FROM commercial_partners WHERE name=?')){
                const [name]=args;
                return {first:async()=>({
                  id:'partner-'+country,
                  name,
                  country_code:country,
                  partner_type:'supplier',
                  relationship_stage:'introduced',
                  source_channel:'manual',
                  locality:country==='CN'?'Guangdong':'Indore',
                  website:'https://example.com/',
                  capabilities_json:'["manufacturer-exporter","oem-odm"]',
                  sectors_json:'["industrial-supply"]',
                  source_note:'private review',
                  commercial_priority:3,
                  next_action:'Review commercial terms',
                  next_action_due:'2027-02-01',
                  last_interaction_at:null,
                  updated_at:'2027-01-01'
                })};
              }
              throw new Error('Unexpected commercial partner query: '+sql);
            }
          };
        }
      }
    };
    const response=await upsertCommercialPartner(new Request('https://api.example/api/admin/commercial-partners',{
      method:'POST',
      headers:{Authorization:'Bearer synthetic-admin-token','Content-Type':'application/json'},
      body:JSON.stringify({
        name:country==='CN'?'China Export Manufacturer':'India Technical Manufacturer',
        country_code:country,
        partner_type:'supplier',
        relationship_stage:'introduced',
        source_channel:'manual',
        locality:country==='CN'?'Guangdong':'Indore',
        website:'https://example.com/',
        capabilities:['manufacturer-exporter','oem-odm'],
        sectors:['industrial-supply']
      })
    }),env);
    assert.equal(response.status,201);
    const body=await response.json();
    assert.equal(body.ok,true);
    assert.equal(body.partner.country_code,country);
    assert.equal(insertedArgs?.[2],country);
  }
});
