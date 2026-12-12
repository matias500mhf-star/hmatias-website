import {
  isAdmin,
  encryptPrivateText,
  decryptPrivateText,
  normalizeRequirement
} from './sourcing.js';

const COUNTRIES=new Set(['AO','NA','ZA']);
const CHANNELS=new Set(['formal','informal','regional']);
const ROLES=new Set(['manufacturer','distributor','representative','supplier','trader','market_vendor','technical_supplier']);
const QUALITY=new Set(['unverified','source_checked','documented','sample_verified','approved']);
const AVAILABILITY=new Set(['unknown','on_request','confirmed','unavailable']);

const json=(env,data,status=200)=>new Response(JSON.stringify(data),{status,headers:{
  'content-type':'application/json; charset=utf-8',
  'cache-control':'no-store',
  'access-control-allow-origin':env.PUBLIC_ORIGIN||'https://comercialhmatiasps.com'
}});
const fail=(env,status,code,message)=>json(env,{ok:false,error:{code,message}},status);

const clean=(value,max=500)=>{
  if(value==null)return null;
  const valueText=String(value).trim();
  if(!valueText)return null;
  if(valueText.length>max)throw new Error('value_too_long');
  return valueText;
};

const array=(value,max=40)=>Array.isArray(value)
  ?[...new Set(value.map(v=>clean(v,120)).filter(Boolean))].slice(0,max)
  :[];

const safeUrl=value=>{
  if(!value)return null;
  try{
    const u=new URL(value);
    return ['http:','https:'].includes(u.protocol)?u.toString():null;
  }catch{return null}
};

function contactHint(data={}){
  if(data.contact_name)return 'named contact';
  const value=String(data.email||data.phone||data.whatsapp||'').trim();
  if(value.includes('@')){
    const parts=value.split('@');
    return parts[1]?'private@'+parts[1]:'private email';
  }
  const digits=value.replace(/\D/g,'');
  return digits.length>=4?'••••'+digits.slice(-4):'private';
}

function hydrate(row){
  return {
    id:row.id,
    name:row.name,
    country_code:row.country_code,
    market_channel:row.market_channel,
    supplier_role:row.supplier_role,
    location:row.location,
    website:row.website,
    capabilities:JSON.parse(row.capabilities_json||'[]'),
    brands:JSON.parse(row.brands_json||'[]'),
    quality_status:row.quality_status,
    quality_evidence:JSON.parse(row.quality_evidence_json||'[]'),
    availability_status:row.availability_status,
    contact_hint:row.contact_hint,
    internal_notes:row.internal_notes,
    confidentiality:'private',
    last_verified_at:row.last_verified_at,
    updated_at:row.updated_at
  };
}

export function supplierQualityRisk(supplier={}){
  const quality=String(supplier.quality_status||'unverified');
  const market=String(supplier.market_channel||'formal');
  let score={approved:90,sample_verified:80,documented:68,source_checked:52,unverified:25}[quality]||25;
  const flags=[];
  if(market==='informal'){
    score-=12;
    flags.push('informal_market_requires_material_verification');
  }
  if(String(supplier.availability_status||'unknown')==='confirmed')score+=5;
  if(String(supplier.availability_status||'unknown')==='unavailable')score-=35;
  if(!Array.isArray(supplier.quality_evidence)||supplier.quality_evidence.length===0){
    score-=8;
    flags.push('quality_evidence_missing');
  }
  return {score:Math.max(0,Math.min(100,score)),flags};
}

export function scorePrivateSupplierMatch(requirement='',supplier={}){
  const query=normalizeRequirement(requirement);
  const tokens=new Set(query.split(' ').filter(x=>x.length>=3));
  const hay=normalizeRequirement([
    supplier.name,
    supplier.supplier_role,
    ...(supplier.capabilities||[]),
    ...(supplier.brands||[])
  ].filter(Boolean).join(' '));
  let hits=0;
  for(const token of tokens)if(hay.includes(token))hits++;
  const quality=supplierQualityRisk(supplier);
  const capabilityScore=tokens.size?Math.min(60,Math.round((hits/tokens.size)*60)):0;
  const marketBonus=supplier.country_code==='AO'?8:5;
  return {
    match_score:Math.max(0,Math.min(100,capabilityScore+Math.round(quality.score*.32)+marketBonus)),
    quality_score:quality.score,
    risk_flags:quality.flags,
    matched_terms:hits
  };
}

export async function listPrivateSourcingSuppliers(request,env){
  if(!isAdmin(request,env))return fail(env,401,'unauthorized','Admin authorization required.');
  const url=new URL(request.url);
  const q=clean(url.searchParams.get('q'),240);
  const country=String(url.searchParams.get('country')||'').toUpperCase();
  const where=[],params=[];
  if(country){
    if(!COUNTRIES.has(country))return fail(env,400,'invalid_country','Unsupported country.');
    where.push('country_code=?');params.push(country);
  }
  const rows=await env.SOURCE_AO_DB.prepare(
    'SELECT * FROM private_sourcing_suppliers'+(where.length?' WHERE '+where.join(' AND '):'')+' ORDER BY quality_status DESC,updated_at DESC LIMIT 200'
  ).bind(...params).all();
  let suppliers=(rows.results||[]).map(hydrate);
  if(q){
    suppliers=suppliers
      .map(s=>({...s,...scorePrivateSupplierMatch(q,s)}))
      .filter(s=>s.match_score>=20)
      .sort((a,b)=>b.match_score-a.match_score||b.quality_score-a.quality_score);
  }
  return json(env,{ok:true,confidential:true,suppliers});
}

export async function getPrivateSourcingSupplierContact(request,env,id){
  if(!isAdmin(request,env))return fail(env,401,'unauthorized','Admin authorization required.');
  const row=await env.SOURCE_AO_DB.prepare(
    'SELECT id,name,private_contact_encrypted,contact_hint FROM private_sourcing_suppliers WHERE id=?'
  ).bind(id).first();
  if(!row)return fail(env,404,'supplier_not_found','Private supplier does not exist.');
  let contact=null;
  if(row.private_contact_encrypted){
    try{
      contact=JSON.parse(await decryptPrivateText(row.private_contact_encrypted,env.PII_ENCRYPTION_KEY));
    }catch{
      return fail(env,503,'private_contact_unavailable','Private supplier contact could not be decrypted.');
    }
  }
  return json(env,{ok:true,confidential:true,supplier:{id:row.id,name:row.name,contact_hint:row.contact_hint,contact}});
}

export async function upsertPrivateSourcingSupplier(request,env){
  if(!isAdmin(request,env))return fail(env,401,'unauthorized','Admin authorization required.');
  if(!env.PII_ENCRYPTION_KEY)return fail(env,503,'privacy_key_unavailable','Secure supplier storage is not configured.');
  let input;
  try{input=await request.json()}catch{return fail(env,400,'invalid_json','A JSON body is required.');}
  let name,country,channel,role,location,website,quality,availability,notes,lastVerified;
  try{
    name=clean(input?.name,220);
    country=String(input?.country_code||'AO').toUpperCase();
    channel=clean(input?.market_channel,30)||'formal';
    role=clean(input?.supplier_role,40)||'supplier';
    location=clean(input?.location,180);
    website=clean(input?.website,600);
    quality=clean(input?.quality_status,30)||'unverified';
    availability=clean(input?.availability_status,30)||'unknown';
    notes=clean(input?.internal_notes,1200);
    lastVerified=clean(input?.last_verified_at,80);
  }catch{return fail(env,400,'invalid_fields','Supplier fields are invalid.');}
  if(!name||!COUNTRIES.has(country)||!CHANNELS.has(channel)||!ROLES.has(role)||!QUALITY.has(quality)||!AVAILABILITY.has(availability)){
    return fail(env,400,'invalid_fields','Supplier name, market, role, quality and availability are invalid.');
  }
  if(website&&!safeUrl(website))return fail(env,400,'invalid_website','Website must use HTTP or HTTPS.');
  const capabilities=array(input?.capabilities,50);
  const brands=array(input?.brands,30);
  const evidence=array(input?.quality_evidence,30);
  const contact=input?.private_contact&&typeof input.private_contact==='object'?input.private_contact:null;
  const encrypted=contact?await encryptPrivateText(JSON.stringify(contact),env.PII_ENCRYPTION_KEY):null;
  const hint=contact?contactHint(contact):null;
  const supplierId=clean(input?.id,120)||'ps_'+crypto.randomUUID().replaceAll('-','').slice(0,24);

  await env.SOURCE_AO_DB.prepare(`
    INSERT INTO private_sourcing_suppliers(
      id,name,country_code,market_channel,supplier_role,location,website,capabilities_json,brands_json,
      quality_status,quality_evidence_json,availability_status,private_contact_encrypted,contact_hint,
      internal_notes,last_verified_at
    ) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)
    ON CONFLICT(id) DO UPDATE SET
      name=excluded.name,country_code=excluded.country_code,market_channel=excluded.market_channel,
      supplier_role=excluded.supplier_role,location=excluded.location,website=excluded.website,
      capabilities_json=excluded.capabilities_json,brands_json=excluded.brands_json,
      quality_status=excluded.quality_status,quality_evidence_json=excluded.quality_evidence_json,
      availability_status=excluded.availability_status,
      private_contact_encrypted=COALESCE(excluded.private_contact_encrypted,private_sourcing_suppliers.private_contact_encrypted),
      contact_hint=COALESCE(excluded.contact_hint,private_sourcing_suppliers.contact_hint),
      internal_notes=excluded.internal_notes,last_verified_at=excluded.last_verified_at,updated_at=CURRENT_TIMESTAMP
  `).bind(
    supplierId,name,country,channel,role,location,safeUrl(website),JSON.stringify(capabilities),JSON.stringify(brands),
    quality,JSON.stringify(evidence),availability,encrypted,hint,notes,lastVerified
  ).run();

  const row=await env.SOURCE_AO_DB.prepare('SELECT * FROM private_sourcing_suppliers WHERE id=?').bind(supplierId).first();
  return json(env,{ok:true,confidential:true,supplier:hydrate(row)},201);
}

function supplierCountry(location=''){
  const text=String(location).toLowerCase();
  if(/namibia/.test(text))return 'NA';
  if(/south\\s+africa|africa do sul/.test(text))return 'ZA';
  return 'AO';
}

function supplierCountry(location=''){
  const text=String(location).toLowerCase();
  if(/namibia/.test(text))return 'NA';
  if(/south\\s+africa|africa do sul/.test(text))return 'ZA';
  return 'AO';
}

export async function migrateLegacySupplierContacts(request,env){
  if(!isAdmin(request,env))return fail(env,401,'unauthorized','Admin authorization required.');
  if(!env.PII_ENCRYPTION_KEY)return fail(env,503,'privacy_key_unavailable','Secure supplier storage is not configured.');

  let input={};
  try{
    const raw=await request.text();
    if(new TextEncoder().encode(raw).byteLength>200000)return fail(env,413,'payload_too_large','Supplier migration payload exceeds 200 KB.');
    input=raw?JSON.parse(raw):{};
  }catch{return fail(env,400,'invalid_json','A valid JSON migration payload is required.');}

  let imported=Array.isArray(input?.suppliers)?input.suppliers:[];
  if(imported.length>100)return fail(env,413,'too_many_suppliers','Supplier migration is limited to 100 records per request.');

  try{
    const legacyRows=await env.SOURCE_AO_DB.prepare(`
      SELECT id,name,location,website,public_status,last_verified_at,categories_json,capabilities_json,
             phone,whatsapp,email
      FROM suppliers
      WHERE NULLIF(TRIM(COALESCE(phone,'')),'') IS NOT NULL
         OR NULLIF(TRIM(COALESCE(whatsapp,'')),'') IS NOT NULL
         OR NULLIF(TRIM(COALESCE(email,'')),'') IS NOT NULL
    `).all();

    // A new production D1 may not contain the earlier seed rows. Recover the
    // pinned legacy source inside this Worker, then encrypt contacts before
    // writing them to private storage.
    if(!imported.length&&!((legacyRows.results||[]).length)){
      const sourceUrl='https://raw.githubusercontent.com/matias500mhf-star/hmatias-website/2de50ecc5d02cce4d5f600ab59813431bda04a18/source-ao/data/suppliers.json';
      const sourceResponse=await fetch(sourceUrl,{headers:{accept:'application/json'}});
      if(!sourceResponse.ok)throw new Error('legacy_supplier_source_unavailable');
      const sourceText=await sourceResponse.text();
      if(new TextEncoder().encode(sourceText).byteLength>200000)throw new Error('legacy_supplier_source_too_large');
      const sourceData=JSON.parse(sourceText);
      if(!Array.isArray(sourceData.suppliers))throw new Error('legacy_supplier_source_invalid');
      imported=sourceData.suppliers;
    }

    const records=new Map();
    for(const row of legacyRows.results||[]){
      records.set(row.id,{
        ...row,
        contact:{
          ...(row.phone?{phone:String(row.phone)}:{}),
          ...(row.whatsapp?{whatsapp:String(row.whatsapp)}:{}),
          ...(row.email?{email:String(row.email)}:{})
        }
      });
    }

    for(const row of imported){
      const id=clean(row?.id,120);
      const name=clean(row?.name,220);
      if(!id||!name)continue;
      const contact={
        ...(clean(row.phone,80)?{phone:clean(row.phone,80)}:{}),
        ...(clean(row.whatsapp,80)?{whatsapp:clean(row.whatsapp,80)}:{}),
        ...(clean(row.email,180)?{email:clean(row.email,180)}:{})
      };
      if(!Object.keys(contact).length)continue;
      const existing=records.get(id)||{};
      if(!existing.contact){
        const alreadyPrivate=await env.SOURCE_AO_DB.prepare(
          'SELECT private_contact_encrypted FROM private_sourcing_suppliers WHERE id=?'
        ).bind(id).first();
        if(alreadyPrivate?.private_contact_encrypted)continue;
      }
      let categories=Array.isArray(row.category)?row.category:[];
      if(!categories.length&&existing.categories_json){
        try{categories=JSON.parse(existing.categories_json||'[]')}catch{categories=[]}
      }
      const capabilities=Array.isArray(row.capabilities)?row.capabilities:[];
      records.set(id,{
        ...existing,
        id,name,
        location:clean(row.location,180)||existing.location||'Angola',
        website:safeUrl(row.website)||existing.website||null,
        public_status:clean(row.verification_status,40)||existing.public_status||'source_checked',
        last_verified_at:clean(row.last_verified_at,80)||existing.last_verified_at||null,
        categories_json:JSON.stringify(array(categories,50)),
        capabilities_json:JSON.stringify(array(capabilities,50)),
        contact
      });
    }

    const statements=[];
    let migratedCount=0;
    for(const row of records.values()){
      const contact=row.contact||{};
      const encrypted=await encryptPrivateText(JSON.stringify(contact),env.PII_ENCRYPTION_KEY);
      const location=row.location||'Angola';
      const country=supplierCountry(location);
      const quality=QUALITY.has(row.public_status)?row.public_status:'source_checked';
      const capabilities=(()=>{try{return JSON.parse(row.capabilities_json||'[]')}catch{return []}})();
      const brands=[];
      statements.push(env.SOURCE_AO_DB.prepare(`
        INSERT INTO private_sourcing_suppliers(
          id,name,country_code,market_channel,supplier_role,location,website,capabilities_json,brands_json,
          quality_status,quality_evidence_json,availability_status,private_contact_encrypted,contact_hint,
          internal_notes,last_verified_at
        ) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)
        ON CONFLICT(id) DO UPDATE SET
          name=excluded.name,country_code=excluded.country_code,market_channel=excluded.market_channel,
          supplier_role=excluded.supplier_role,location=excluded.location,website=excluded.website,
          capabilities_json=excluded.capabilities_json,
          private_contact_encrypted=excluded.private_contact_encrypted,
          contact_hint=excluded.contact_hint,
          last_verified_at=COALESCE(excluded.last_verified_at,private_sourcing_suppliers.last_verified_at),
          updated_at=CURRENT_TIMESTAMP
      `).bind(
        row.id,row.name,country,country==='AO'?'formal':'regional','supplier',location,
        safeUrl(row.website),JSON.stringify(array(capabilities,50)),JSON.stringify(brands),
        quality,'[]','unknown',encrypted,contactHint(contact),null,row.last_verified_at||null
      ));
      migratedCount++;
    }

    const candidateRows=await env.SOURCE_AO_DB.prepare(`
      SELECT id,phone,whatsapp,email FROM search_candidates
      WHERE NULLIF(TRIM(COALESCE(phone,'')),'') IS NOT NULL
         OR NULLIF(TRIM(COALESCE(whatsapp,'')),'') IS NOT NULL
         OR NULLIF(TRIM(COALESCE(email,'')),'') IS NOT NULL
    `).all();
    for(const row of candidateRows.results||[]){
      const contact={
        ...(row.phone?{phone:String(row.phone)}:{}),
        ...(row.whatsapp?{whatsapp:String(row.whatsapp)}:{}),
        ...(row.email?{email:String(row.email)}:{})
      };
      const encrypted=await encryptPrivateText(JSON.stringify(contact),env.PII_ENCRYPTION_KEY);
      statements.push(env.SOURCE_AO_DB.prepare(`
        UPDATE search_candidates SET private_contact_encrypted=?,
          phone=NULL,whatsapp=NULL,email=NULL WHERE id=?
      `).bind(encrypted,row.id));
    }

    // Legacy supplier rows are cleared only after every contact has been encrypted successfully.
    statements.push(env.SOURCE_AO_DB.prepare(`
      UPDATE suppliers SET phone=NULL,whatsapp=NULL,email=NULL
      WHERE phone IS NOT NULL OR whatsapp IS NOT NULL OR email IS NOT NULL
    `));
    if(statements.length)await env.SOURCE_AO_DB.batch(statements);

    const [supplierRemaining,candidateRemaining]=await Promise.all([
      env.SOURCE_AO_DB.prepare(`
        SELECT COUNT(*) total FROM suppliers
        WHERE NULLIF(TRIM(COALESCE(phone,'')),'') IS NOT NULL
           OR NULLIF(TRIM(COALESCE(whatsapp,'')),'') IS NOT NULL
           OR NULLIF(TRIM(COALESCE(email,'')),'') IS NOT NULL
      `).first(),
      env.SOURCE_AO_DB.prepare(`
        SELECT COUNT(*) total FROM search_candidates
        WHERE NULLIF(TRIM(COALESCE(phone,'')),'') IS NOT NULL
           OR NULLIF(TRIM(COALESCE(whatsapp,'')),'') IS NOT NULL
           OR NULLIF(TRIM(COALESCE(email,'')),'') IS NOT NULL
      `).first()
    ]);
    const remaining=Number(supplierRemaining?.total||0)+Number(candidateRemaining?.total||0);
    if(remaining!==0)return fail(env,503,'legacy_contact_cleanup_incomplete','Legacy supplier contact cleanup did not complete.');
    const privateContactCount=await env.SOURCE_AO_DB.prepare(
      'SELECT COUNT(*) total FROM private_sourcing_suppliers WHERE private_contact_encrypted IS NOT NULL'
    ).first();
    return json(env,{
      ok:true,
      confidential:true,
      imported_private_suppliers:migratedCount,
      migrated_legacy_candidates:(candidateRows.results||[]).length,
      private_supplier_contacts_total:Number(privateContactCount?.total||0),
      remaining_legacy_contacts:0
    });
  }catch{
    return fail(env,503,'legacy_contact_migration_failed','Legacy supplier contact migration could not be completed safely.');
  }
}
