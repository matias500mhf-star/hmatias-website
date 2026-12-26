const required=[
  'ZOHO_CLIENT_ID','ZOHO_CLIENT_SECRET','ZOHO_REFRESH_TOKEN','ZOHO_ACCOUNT_ID',
  'ZOHO_ACCOUNTS_BASE_URL','ZOHO_MAIL_API_BASE_URL',
  'SOURCE_AO_ALERT_FROM','SOURCE_AO_ALERT_TO'
];
const missing=required.filter(name=>!String(process.env[name]||'').trim());
if(missing.length) throw new Error('Zoho Staging smoke configuration is incomplete: '+missing.join(', '));

const centres=new Map([
  ['https://accounts.zoho.com','https://mail.zoho.com'],
  ['https://accounts.zoho.eu','https://mail.zoho.eu'],
  ['https://accounts.zoho.in','https://mail.zoho.in'],
  ['https://accounts.zoho.com.au','https://mail.zoho.com.au'],
  ['https://accounts.zoho.jp','https://mail.zoho.jp'],
  ['https://accounts.zohocloud.ca','https://mail.zohocloud.ca'],
  ['https://accounts.zoho.com.cn','https://mail.zoho.com.cn'],
  ['https://accounts.zoho.ae','https://mail.zoho.ae'],
  ['https://accounts.zoho.sa','https://mail.zoho.sa']
]);
const accountsBase=process.env.ZOHO_ACCOUNTS_BASE_URL.replace(/\/$/,'');
const mailBase=process.env.ZOHO_MAIL_API_BASE_URL.replace(/\/$/,'');
if(centres.get(accountsBase)!==mailBase) throw new Error('Zoho OAuth and Mail API data centres do not match.');
if(!/^[0-9]{6,24}$/.test(process.env.ZOHO_ACCOUNT_ID)) throw new Error('ZOHO_ACCOUNT_ID is invalid.');
const validAddress=value=>/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
const from=process.env.SOURCE_AO_ALERT_FROM;
const to=process.env.SOURCE_AO_ALERT_TO;
if(!validAddress(from)||!validAddress(to)) throw new Error('Zoho Staging sender or recipient address is invalid.');

const tokenUrl=new URL(accountsBase+'/oauth/v2/token');
tokenUrl.searchParams.set('grant_type','refresh_token');
tokenUrl.searchParams.set('client_id',process.env.ZOHO_CLIENT_ID);
tokenUrl.searchParams.set('client_secret',process.env.ZOHO_CLIENT_SECRET);
tokenUrl.searchParams.set('refresh_token',process.env.ZOHO_REFRESH_TOKEN);

const tokenResponse=await fetch(tokenUrl.toString(),{
  method:'POST',
  headers:{accept:'application/json'},
  signal:AbortSignal.timeout(12000)
});
const tokenData=await tokenResponse.json().catch(()=>null);
if(!tokenResponse.ok||typeof tokenData?.access_token!=='string'||!tokenData.access_token){
  const code=typeof tokenData?.error==='string'?tokenData.error:'unknown';
  throw new Error('Zoho OAuth refresh was rejected (HTTP '+tokenResponse.status+', code '+code+'). No credential values were logged.');
}

const now=new Date();
const stamp=now.toISOString().replace(/[-:.TZ]/g,'').slice(0,14);
const subject='HMATIAS | SOURCE AO STAGING | Zoho Mail test '+stamp;
const content=[
  'Esta e uma mensagem automatica de teste do ambiente SOURCE AO Staging (PR #327).',
  'Confirma a autenticacao OAuth e a aceitacao de envio pela API Zoho Mail.',
  'Nao contem dados de clientes, pedidos comerciais ou informacao confidencial.',
  'Nao e necessaria qualquer resposta.',
  '',
  'HMATIAS - Prestacao de Servicos SU, Lda'
].join('\n');

const mailResponse=await fetch(mailBase+'/api/accounts/'+encodeURIComponent(process.env.ZOHO_ACCOUNT_ID)+'/messages',{
  method:'POST',
  headers:{
    authorization:'Zoho-oauthtoken '+tokenData.access_token,
    accept:'application/json',
    'content-type':'application/json'
  },
  body:JSON.stringify({fromAddress:from,toAddress:to,subject,content}),
  signal:AbortSignal.timeout(12000)
});
const mailData=await mailResponse.json().catch(()=>null);
if(!mailResponse.ok||Number(mailData?.status?.code)!==200){
  const providerCode=mailData?.status?.code??'unknown';
  throw new Error('Zoho Mail did not accept the synthetic Staging message (HTTP '+mailResponse.status+', provider code '+providerCode+').');
}
console.log(JSON.stringify({
  zoho_mail_smoke:'PASS',
  sender:from,
  recipient:to,
  subject,
  provider_message_id:mailData?.data?.messageId??null,
  result:'Zoho accepted one synthetic Staging email. Confirm receipt in the destination mailbox.'
},null,2));
