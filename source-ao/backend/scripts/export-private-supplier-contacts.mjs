import {writeFile,chmod} from 'node:fs/promises';

const [outputPath]=process.argv.slice(2);
if(!outputPath){
  console.error('A protected temporary output path is required.');
  process.exit(2);
}

const raw=process.env.SOURCE_AO_PRIVATE_SUPPLIER_CONTACTS_JSON;
if(!raw){
  console.error('The production environment secret SOURCE_AO_PRIVATE_SUPPLIER_CONTACTS_JSON is required.');
  process.exit(2);
}
if(Buffer.byteLength(raw,'utf8')>180000){
  console.error('The private supplier migration secret exceeds the permitted size.');
  process.exit(2);
}

let parsed;
try{parsed=JSON.parse(raw)}catch{
  console.error('The private supplier migration secret is not valid JSON.');
  process.exit(2);
}
if(!parsed||typeof parsed!=='object'||!Array.isArray(parsed.suppliers)||parsed.suppliers.length>100){
  console.error('The private supplier migration secret must contain a suppliers array with at most 100 records.');
  process.exit(2);
}

const clean=(value,max)=>{
  const result=String(value??'').trim();
  if(!result)return null;
  if(result.length>max)throw new Error('field_too_long');
  return result;
};

let suppliers;
try{
  const ids=new Set();
  suppliers=parsed.suppliers.map(row=>{
    const id=clean(row?.id,120);
    const name=clean(row?.name,220);
    const phone=clean(row?.phone,80);
    const whatsapp=clean(row?.whatsapp,80);
    const email=clean(row?.email,180);
    if(!id||!name||(!phone&&!whatsapp&&!email))throw new Error('invalid_supplier_record');
    if(ids.has(id))throw new Error('duplicate_supplier_id');
    ids.add(id);
    return {
      id,
      name,
      location:clean(row?.location,180),
      website:clean(row?.website,600),
      verification_status:clean(row?.verification_status,40)||'source_checked',
      last_verified_at:clean(row?.last_verified_at,80),
      category:Array.isArray(row?.category)?row.category.slice(0,50).map(x=>clean(x,120)).filter(Boolean):[],
      capabilities:Array.isArray(row?.capabilities)?row.capabilities.slice(0,50).map(x=>clean(x,120)).filter(Boolean):[],
      phone,
      whatsapp,
      email
    };
  });
}catch{
  console.error('The private supplier migration secret contains invalid or duplicate supplier records.');
  process.exit(2);
}

const payload=JSON.stringify({suppliers});
if(Buffer.byteLength(payload,'utf8')>190000){
  console.error('The validated private supplier payload exceeds the API size limit.');
  process.exit(2);
}
await writeFile(outputPath,payload,{encoding:'utf8',mode:0o600,flag:'wx'});
await chmod(outputPath,0o600);
console.log(`Prepared ${suppliers.length} private supplier records from the protected production environment.`);
