import test from 'node:test';
import assert from 'node:assert/strict';
import {handleZohoMailWebhook,pruneZohoMailWebhookEvents} from '../src/zoho-mail-webhook.js';
import {decryptPrivateText,encryptPrivateText} from '../src/sourcing.js';
const key='test-only-zoho-webhook-encryption-key',secret='test-only-zoho-mail-webhook-secret';
const payload={messageId:'1726208416259127700',fromAddress:'cliente@example.invalid',toAddress:'"HMATIAS Geral" <geral@comercialhmatiasps.com>',subject:'Pedido de cotação',receivedTime:1766790000000,html:'THIS MUST NOT BE STORED'};
const encoder=new TextEncoder();
async function sign(body,hookSecret=secret){
 const cryptoKey=await crypto.subtle.importKey('raw',encoder.encode(hookSecret),{name:'HMAC',hash:'SHA-256'},false,['sign']);
 const signature=await crypto.subtle.sign('HMAC',cryptoKey,encoder.encode(body));let binary='';
 for(const byte of new Uint8Array(signature))binary+=String.fromCharCode(byte);return btoa(binary);
}
function database(){
 const config=new Map(),events=new Map();
 return {config,events,prepare(sql){let args=[];return {
  bind(...values){args=values;return this;},
  async first(){if(sql.includes('SELECT encrypted_secret'))return config.has('mail')?{encrypted_secret:config.get('mail')}:null;return null;},
  async run(){
   if(sql.includes('INSERT INTO zoho_mail_webhook_config')){if(!config.has('mail'))config.set('mail',args[0]);return {meta:{changes:1}};}
   if(sql.includes('INSERT OR IGNORE INTO zoho_mail_webhook_events')){if(events.has(args[0]))return {meta:{changes:0}};events.set(args[0],{message_id:args[1],encrypted_metadata:args[2],received_at:args[3]});return {meta:{changes:1}};}
   if(sql.includes('DELETE FROM zoho_mail_webhook_events'))return {meta:{changes:0}};
   return {meta:{changes:1}};
  }
 };}};
}
function request(body,signature,hookSecretValue){
 const headers={'content-type':'application/json','x-hook-signature':signature};if(hookSecretValue)headers['x-hook-secret']=hookSecretValue;
 return new Request('https://source-ao-api-staging.example.workers.dev/api/webhooks/zoho/mail',{method:'POST',headers,body});
}
const env=(db,extra={})=>({SOURCE_AO_ENV:'staging',ZOHO_MAIL_WEBHOOK_ENABLED:'true',ZOHO_MAIL_WEBHOOK_TO:'geral@comercialhmatiasps.com',SOURCE_AO_DB:db,PII_ENCRYPTION_KEY:key,...extra});
test('registers the Zoho first-delivery secret only after validating its HMAC signature',async()=>{
 const db=database(),body=JSON.stringify(payload),signature=await sign(body);
 const response=await handleZohoMailWebhook(request(body,signature,secret),env(db));
 assert.equal(response.status,200);assert.deepEqual(await response.json(),{ok:true,accepted:true,duplicate:false});
 assert.equal(db.config.has('mail'),true);assert.equal(db.events.size,1);
 const saved=JSON.parse(await decryptPrivateText(db.events.values().next().value.encrypted_metadata,key));
 assert.equal(saved.fromAddress,payload.fromAddress);assert.equal(saved.subject,payload.subject);
 assert.equal(JSON.stringify(saved).includes('THIS MUST NOT BE STORED'),false);
 assert.equal(JSON.stringify([...db.events.values()]).includes('Pedido de cotação'),false);
});
test('accepts Zoho initial configuration handshake even when its sample payload is not for the target mailbox',async()=>{
 const db=database(),sample={...payload,toAddress:'sample@example.invalid'},body=JSON.stringify(sample);
 const response=await handleZohoMailWebhook(request(body,await sign(body),secret),env(db));
 assert.equal(response.status,200);assert.deepEqual(await response.json(),{ok:true,registered:true,accepted:false});
 assert.equal(db.config.has('mail'),true);assert.equal(db.events.size,0);
});
test('uses the stored encrypted secret on later Zoho deliveries and ignores spoofed secret headers',async()=>{
 const db=database(),body=JSON.stringify(payload);db.config.set('mail',await encryptPrivateText(secret,key));
 assert.equal((await handleZohoMailWebhook(request(body,await sign(body),'attacker-secret'),env(db))).status,200);
 assert.equal((await handleZohoMailWebhook(request(body,await sign(body,'attacker-secret'),'attacker-secret'),env(db))).status,401);
});
test('rejects invalid signatures, non-staging environments, wrong recipient and oversized payloads',async()=>{
 const db=database(),body=JSON.stringify(payload);
 assert.equal((await handleZohoMailWebhook(request(body,'bad',secret),env(db))).status,401);
 assert.equal((await handleZohoMailWebhook(request(body,await sign(body),secret),env(db,{SOURCE_AO_ENV:'production'}))).status,404);
 const wrong=JSON.stringify({...payload,toAddress:'someone@example.invalid'});
 db.config.set('mail',await encryptPrivateText(secret,key));
 assert.equal((await handleZohoMailWebhook(request(wrong,await sign(wrong)),env(db))).status,400);
 const large=' '.repeat(32769);assert.equal((await handleZohoMailWebhook(request(large,await sign(large),secret),env(db))).status,413);
});
test('deduplicates repeated message IDs without storing message bodies',async()=>{
 const db=database(),body=JSON.stringify(payload);db.config.set('mail',await encryptPrivateText(secret,key));
 const first=await handleZohoMailWebhook(request(body,await sign(body)),env(db));
 const second=await handleZohoMailWebhook(request(body,await sign(body)),env(db));
 assert.equal((await first.json()).duplicate,false);assert.equal((await second.json()).duplicate,true);assert.equal(db.events.size,1);
});
test('prunes webhook event metadata after the retention window',async()=>{
 let deleted=0;const db={prepare(sql){return {bind(){return this;},async run(){if(sql.includes('DELETE FROM zoho_mail_webhook_events'))deleted=3;return {meta:{changes:deleted}};}};}};
 assert.equal(await pruneZohoMailWebhookEvents({SOURCE_AO_DB:db}),3);
});
