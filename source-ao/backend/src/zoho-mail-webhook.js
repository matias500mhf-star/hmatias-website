import {encryptPrivateText,decryptPrivateText,sha256Hex} from './sourcing.js';
const encoder=new TextEncoder();
const MAX_BODY_BYTES=32768;
const TARGET_DEFAULT='geral@comercialhmatiasps.com';
function json(body,status=200){return new Response(JSON.stringify(body),{status,headers:{'content-type':'application/json; charset=utf-8','cache-control':'no-store','x-content-type-options':'nosniff'}});}
function secureEqual(a,b){if(typeof a!=='string'||typeof b!=='string'||a.length!==b.length)return false;let diff=0;for(let i=0;i<a.length;i++)diff|=a.charCodeAt(i)^b.charCodeAt(i);return diff===0;}
async function signatureFor(secret,rawBytes){
 const key=await crypto.subtle.importKey('raw',encoder.encode(secret),{name:'HMAC',hash:'SHA-256'},false,['sign']);
 const digest=await crypto.subtle.sign('HMAC',key,rawBytes);let binary='';
 for(const byte of new Uint8Array(digest))binary+=String.fromCharCode(byte);
 return btoa(binary);
}
async function validSignature(secret,rawBytes,provided){if(!secret||!provided)return false;return secureEqual(await signatureFor(secret,rawBytes),provided.trim());}
function normalizeMailEvent(payload,target){
 if(!payload||typeof payload!=='object'||Array.isArray(payload))return null;
 const from=typeof payload.fromAddress==='string'?payload.fromAddress.trim().slice(0,320):'';
 const to=typeof payload.toAddress==='string'?payload.toAddress.trim().slice(0,500):'';
 const subject=typeof payload.subject==='string'?payload.subject.trim().slice(0,300):'';
 const messageId=String(payload.messageId??'').trim().slice(0,200);
 const rawTime=payload.receivedTime??payload.sentDateInGMT??payload.sentDate;
 if(rawTime===undefined||rawTime===null||rawTime==='')return null;
 const timeNumber=typeof rawTime==='number'?rawTime:Number(rawTime);
 const date=Number.isFinite(timeNumber)&&timeNumber>0?new Date(timeNumber<100000000000?timeNumber*1000:timeNumber):new Date(rawTime||0);
 if(!from||!to||!subject||!Number.isFinite(date.getTime())||!to.toLowerCase().includes(target.toLowerCase()))return null;
 return {messageId,fromAddress:from,toAddress:to,subject,receivedAt:date.toISOString()};
}
async function loadStoredSecret(env){
 const row=await env.SOURCE_AO_DB.prepare("SELECT encrypted_secret FROM zoho_mail_webhook_config WHERE integration_key='mail'").first();
 if(!row?.encrypted_secret)return null;
 return decryptPrivateText(row.encrypted_secret,env.PII_ENCRYPTION_KEY);
}
export async function handleZohoMailWebhook(request,env){
 if(env.SOURCE_AO_ENV!=='staging'||env.ZOHO_MAIL_WEBHOOK_ENABLED!=='true')return json({ok:false,error:{code:'not_found'}},404);
 if(request.method!=='POST')return json({ok:false,error:{code:'method_not_allowed'}},405);
 if(!env.SOURCE_AO_DB||!env.PII_ENCRYPTION_KEY)return json({ok:false,error:{code:'webhook_not_configured'}},503);
 if(!(request.headers.get('content-type')||'').toLowerCase().includes('application/json'))return json({ok:false,error:{code:'json_required'}},415);
 if(Number(request.headers.get('content-length')||0)>MAX_BODY_BYTES)return json({ok:false,error:{code:'payload_too_large'}},413);
 let rawBytes;try{rawBytes=new Uint8Array(await request.arrayBuffer());}catch{return json({ok:false,error:{code:'invalid_body'}},400);}
 if(rawBytes.byteLength===0||rawBytes.byteLength>MAX_BODY_BYTES)return json({ok:false,error:{code:'payload_too_large'}},413);
 const signature=request.headers.get('x-hook-signature')||'';
 let storedSecret;try{storedSecret=await loadStoredSecret(env);}catch{return json({ok:false,error:{code:'webhook_secret_unavailable'}},503);}
 const firstSecret=storedSecret?null:(request.headers.get('x-hook-secret')||'').trim();
 const signingSecret=storedSecret||firstSecret;
 if(!signingSecret||signingSecret.length<16||signingSecret.length>512||!(await validSignature(signingSecret,rawBytes,signature)))return json({ok:false,error:{code:'invalid_webhook_signature'}},401);
 let payload;try{payload=JSON.parse(new TextDecoder().decode(rawBytes));}catch{return json({ok:false,error:{code:'invalid_json'}},400);}
 const target=String(env.ZOHO_MAIL_WEBHOOK_TO||TARGET_DEFAULT).trim().toLowerCase();
 if(target!==TARGET_DEFAULT)return json({ok:false,error:{code:'invalid_webhook_target'}},503);
 try{
  if(!storedSecret){
   const encryptedSecret=await encryptPrivateText(firstSecret,env.PII_ENCRYPTION_KEY);
   await env.SOURCE_AO_DB.prepare("INSERT INTO zoho_mail_webhook_config(integration_key,encrypted_secret,created_at,updated_at) VALUES('mail',?,?,?) ON CONFLICT(integration_key) DO NOTHING").bind(encryptedSecret,new Date().toISOString(),new Date().toISOString()).run();
   const persisted=await loadStoredSecret(env);
   if(!persisted||!(await validSignature(persisted,rawBytes,signature)))return json({ok:false,error:{code:'webhook_secret_registration_conflict'}},409);
  }
  const event=normalizeMailEvent(payload,target);
  if(!event){
   return !storedSecret
     ?json({ok:true,registered:true,accepted:false})
     :json({ok:false,error:{code:'invalid_mail_event'}},400);
  }
  const identity=event.messageId||[event.fromAddress,event.toAddress,event.subject,event.receivedAt].join('|');
  const eventHash=await sha256Hex('zoho-mail-incoming|'+identity);
  const encryptedMetadata=await encryptPrivateText(JSON.stringify(event),env.PII_ENCRYPTION_KEY);
  const inserted=await env.SOURCE_AO_DB.prepare('INSERT OR IGNORE INTO zoho_mail_webhook_events(event_hash,message_id,encrypted_metadata,received_at,created_at) VALUES(?,?,?,?,?)').bind(eventHash,event.messageId||null,encryptedMetadata,event.receivedAt,new Date().toISOString()).run();
  return json({ok:true,accepted:true,duplicate:Number(inserted.meta?.changes||0)===0});
 }catch{return json({ok:false,error:{code:'webhook_persistence_failed'}},503);}
}
export async function pruneZohoMailWebhookEvents(env){
 if(!env.SOURCE_AO_DB)return 0;
 const cutoff=new Date(Date.now()-30*86400000).toISOString();
 const done=await env.SOURCE_AO_DB.prepare('DELETE FROM zoho_mail_webhook_events WHERE created_at<?').bind(cutoff).run();
 return Number(done.meta?.changes||0);
}
