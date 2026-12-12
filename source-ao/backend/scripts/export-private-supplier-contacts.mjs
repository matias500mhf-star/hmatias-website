import {execFileSync} from 'node:child_process';
import {writeFile,chmod} from 'node:fs/promises';

const [sourceRef,outputPath]=process.argv.slice(2);
if(!/^[0-9a-f]{40}$/i.test(sourceRef||'')){
  console.error('A pinned 40-character legacy source commit is required.');
  process.exit(2);
}
if(!outputPath){
  console.error('A protected temporary output path is required.');
  process.exit(2);
}

let raw;
try{
  raw=execFileSync('git',['show',`${sourceRef}:source-ao/data/suppliers.json`],{
    encoding:'utf8',
    maxBuffer:2*1024*1024,
    stdio:['ignore','pipe','pipe']
  });
}catch{
  execFileSync('git',['fetch','--no-tags','--depth=1','origin',sourceRef],{
    stdio:['ignore','ignore','pipe']
  });
  raw=execFileSync('git',['show',`${sourceRef}:source-ao/data/suppliers.json`],{
    encoding:'utf8',
    maxBuffer:2*1024*1024,
    stdio:['ignore','pipe','pipe']
  });
}
const parsed=JSON.parse(raw);
if(!Array.isArray(parsed.suppliers))throw new Error('Legacy supplier source has an invalid shape.');

const suppliers=parsed.suppliers.map(row=>({
  id:String(row.id||'').trim(),
  name:String(row.name||'').trim(),
  location:String(row.location||'').trim(),
  website:row.website||null,
  verification_status:row.verification_status||'source_checked',
  last_verified_at:row.last_verified_at||null,
  category:Array.isArray(row.category)?row.category:[],
  capabilities:Array.isArray(row.capabilities)?row.capabilities:[],
  phone:row.phone||null,
  whatsapp:row.whatsapp||null,
  email:row.email||null
})).filter(row=>row.id&&row.name&&(row.phone||row.whatsapp||row.email));

if(!suppliers.length)throw new Error('Pinned legacy source contains no contact records.');
const payload=JSON.stringify({source_commit:sourceRef,suppliers});
await writeFile(outputPath,payload,{encoding:'utf8',mode:0o600,flag:'wx'});
await chmod(outputPath,0o600);
console.log(`Prepared ${suppliers.length} private supplier records in a protected temporary file.`);
