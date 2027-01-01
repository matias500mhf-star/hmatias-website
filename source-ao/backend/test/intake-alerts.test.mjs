import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {sendPendingIntakeAlerts,deliveryReady,retryMinutes,alertText} from '../src/intake-alerts.js';
import {encryptPrivateText} from '../src/sourcing.js';

const input=()=>({
 id:'alert_sr_sr_test',source_type:'sourcing_request',source_id:'sr_test',
 reference:'SAO-20261009-ABC123',state:'pending',attempts:0
});
function makeDb(secret){
 let state='pending',emailSentAt=null,attempts=0;
 const db={
  get state(){return state},get attempts(){return attempts},get sentAt(){return emailSentAt},
  prepare(sql){let values=[];
   return {bind(...v){values=v;return this},
    async all(){return {results:[input()]}},
    async first(){
     if(sql.includes('FROM sourcing_requests WHERE id=')){
      return {public_ref:'SAO-20261009-ABC123',requirement_text:'HELMET',specification:'EN 397',
       quantity:20,unit:'un',location:'Camama',needed_by:'urgent',status:'received',
       contact_encrypted:await encryptPrivateText('procurement@example.test',secret)};
     }
     return null;
    },
    async run(){
     if(sql.includes("SET state='sent'")){state='sent';emailSentAt=values[0];}
     else if(sql.includes('SET attempts=?')){attempts=values[0];}
     return {success:true}
    }
   };
  }
 };return db;
}
test('no notification claims without email credentials',async()=>{
 const db=makeDb('private_test_key');
 assert.equal(deliveryReady({SOURCE_AO_DB:db}),false);
 const result=await sendPendingIntakeAlerts({SOURCE_AO_DB:db});
 assert.deepEqual(result,{configured:false,processed:0,sent:0,failed:0});
 assert.equal(db.state,'pending');
});
test('retry backoff is bounded',()=>{assert.equal(retryMinutes(1),5);assert.equal(retryMinutes(2),10);assert.equal(retryMinutes(20),1280)});
test('notification has correct reference and requirements',()=>{
 const t=alertText('sourcing_request',{public_ref:'SAO-20261009-ABC123',requirement_text:'PVC',
  specification:'FF',quantity:15,unit:'kg',location:'Camama',needed_by:'urgent',status:'received'},'buyer@example.test');
 assert.match(t,/PVC/);assert.match(t,/15/);assert.match(t,/kg/);assert.match(t,/Camama/);assert.match(t,/FF/);
});
test('stored Source AO requests notify HMATIAS only after provider accepts message',async()=>{
 const db=makeDb('private_test_key'),calls=[];
 const env={SOURCE_AO_DB:db,RESEND_API_KEY:'test-token',SOURCE_AO_ALERT_FROM:'HMATIAS <hello@example.test>',
   SOURCE_AO_ALERT_TO:'geral@example.test',PII_ENCRYPTION_KEY:'private_test_key'};
 const before=globalThis.fetch;
 globalThis.fetch=async(url,args)=>{
   calls.push({url:String(url),body:JSON.parse(args.body),key:args.headers['Idempotency-Key']});
   return new Response(JSON.stringify({id:'email_test'}),{status:200});
 };
 try{
  const x=await sendPendingIntakeAlerts(env);
  assert.equal(x.sent,1);assert.equal(x.failed,0);assert.equal(db.state,'sent');
  assert.equal(calls.length,1);assert.equal(calls[0].body.to[0],'geral@example.test');
  assert.match(calls[0].body.text,/HELMET/);assert.match(calls[0].body.text,/EN 397/);
  assert.match(calls[0].body.text,/procurement@example.test/);
 }finally{globalThis.fetch=before}
});
test('new partner applications are queued and notify the commercial mailbox after provider acceptance',async()=>{
 const secret='partner_private_test_key';
 let state='pending',attempts=0,sentAt=null;
 const profile={
  registration_number:'5000000000',contact_name:'Responsável Teste',contact_role:'Commercial',
  email:'partner@example.test',whatsapp:'+244900000000',portfolio_url:'https://partner.example.test',
  note:'Electrical and facilities capacity'
 };
 const privateProfile=await encryptPrivateText(JSON.stringify(profile),secret);
 const alert={id:'alert_pa_pa_test',source_type:'partner_application',source_id:'pa_test',
  reference:'PA-20261216-TEST01',state:'pending',attempts:0};
 const db={
  get state(){return state},
  get attempts(){return attempts},
  get sentAt(){return sentAt},
  prepare(sql){
   let values=[];
   return {
    bind(...args){values=args;return this},
    async all(){return {results:[alert]}},
    async first(){
     if(sql.includes('FROM partner_applications WHERE id='))return {
      id:'pa_test',reference:alert.reference,company_name:'Empresa Parceira Teste',
      partner_type:'service_provider',locality:'Viana, Luanda',status:'pending_review',
      private_profile_ciphertext:privateProfile
     };
     return null;
    },
    async run(){
     if(sql.includes("SET state='sent'")){state='sent';sentAt=values[0];}
     else if(sql.includes('SET attempts=?'))attempts=values[0];
     return {success:true};
    }
   };
  }
 };
 const calls=[],previous=globalThis.fetch;
 globalThis.fetch=async(url,args)=>{
  calls.push({url:String(url),body:JSON.parse(args.body),key:args.headers['Idempotency-Key']});
  return new Response(JSON.stringify({id:'email_partner_test'}),{status:200});
 };
 try{
  const result=await sendPendingIntakeAlerts({
    SOURCE_AO_DB:db,RESEND_API_KEY:'synthetic-resend-token',
    SOURCE_AO_ALERT_FROM:'HMATIAS <hello@example.test>',
    SOURCE_AO_ALERT_TO:'commercial@example.test',PII_ENCRYPTION_KEY:secret
  });
  assert.equal(result.sent,1);
  assert.equal(result.failed,0);
  assert.equal(db.state,'sent');
  assert.ok(db.sentAt);
  assert.equal(calls.length,1);
  assert.equal(calls[0].url,'https://api.resend.com/emails');
  assert.equal(calls[0].body.to[0],'commercial@example.test');
  assert.match(calls[0].body.subject,/Nova parceria Source AO/);
  assert.match(calls[0].body.text,/Empresa Parceira Teste/);
  assert.match(calls[0].body.text,/Responsável: Responsável Teste/);
  assert.match(calls[0].body.text,/partner@example.test/);
  assert.match(calls[0].body.text,/5000000000/);
  assert.equal(calls[0].key,'sourceao-'+alert.reference);
 }finally{globalThis.fetch=previous}
});

test('the D1 partner application insert trigger creates a private outbox alert',()=>{
 const migration=readFileSync(new URL('../migrations/0023_intake_alert_queue.sql',import.meta.url),'utf8');
 assert.match(migration,/CREATE TRIGGER IF NOT EXISTS queue_partner_application_alert AFTER INSERT ON partner_applications/);
 assert.match(migration,/VALUES\('alert_pa_'\|\|NEW.id,'partner_application',NEW.id,NEW.reference\)/);
});

test('failed email remains pending with retry',async()=>{
 const db=makeDb('test-key');
 const env={SOURCE_AO_DB:db,RESEND_API_KEY:'test',SOURCE_AO_ALERT_FROM:'test@example.test',SOURCE_AO_ALERT_TO:'sales@example.test',PII_ENCRYPTION_KEY:'test-key'};
 const before=globalThis.fetch;globalThis.fetch=async()=>new Response('{}',{status:503});
 try{
  const x=await sendPendingIntakeAlerts(env);assert.equal(x.failed,1);assert.equal(x.sent,0);
  assert.equal(db.state,'pending');assert.equal(db.attempts,1);
 }finally{globalThis.fetch=before}
});
