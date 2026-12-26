import {allowedConfiguredPublicOrigin,applyPublicApiCors} from './public-cors.js';

/**
 * Shared server-side Cloudflare Turnstile verification for public SOURCE AO
 * intake routes. The calling route must validate its allowed Origin before
 * calling this helper. Challenge tokens are never stored.
 */
export async function verifyPublicTurnstile(request,env,token,{fetchFn=fetch}={}) {
  const responseToken=typeof token==='string'?token.trim():'';
  const secret=typeof env?.WEBSITE_LEADS_TURNSTILE_SECRET==='string'
    ?env.WEBSITE_LEADS_TURNSTILE_SECRET.trim():'';
  const origin=request.headers.get('origin')||'';
  if(!responseToken||responseToken.length>2048||!secret)return false;

  let expectedHost='';
  try{
    const parsed=new URL(origin);
    if(parsed.protocol!=='https:')return false;
    expectedHost=parsed.hostname.toLowerCase();
  }catch{return false;}
  if(!expectedHost)return false;

  const challenge=new URLSearchParams({secret,response:responseToken});
  const ip=request.headers.get('CF-Connecting-IP')||'';
  if(ip)challenge.set('remoteip',ip);

  try{
    const response=await fetchFn('https://challenges.cloudflare.com/turnstile/v0/siteverify',{
      method:'POST',
      headers:{'content-type':'application/x-www-form-urlencoded'},
      body:challenge,
      signal:AbortSignal.timeout(10000)
    });
    if(!response.ok)return false;
    const confirmation=await response.json();
    return confirmation?.success===true&&
      typeof confirmation.hostname==='string'&&
      confirmation.hostname.toLowerCase()===expectedHost;
  }catch{return false;}
}

export function publicIntakeOriginAllowed(request,env={}) {
  return Boolean(allowedConfiguredPublicOrigin(request,env));
}

export function publicIntakeConfig(request,env={}) {
  if(!publicIntakeOriginAllowed(request,env)){
    return new Response(JSON.stringify({ok:false,error:{code:'origin_not_allowed'}}),{
      status:403,headers:{'content-type':'application/json; charset=utf-8','cache-control':'no-store'}
    });
  }
  const siteKey=typeof env.WEBSITE_LEADS_TURNSTILE_SITE_KEY==='string'
    ?env.WEBSITE_LEADS_TURNSTILE_SITE_KEY.trim():'';
  const enabled=Boolean(env.SOURCE_AO_DB&&env.PII_ENCRYPTION_KEY&&
    env.WEBSITE_LEADS_TURNSTILE_SECRET&&/^[0-9A-Za-z_-]{8,180}$/.test(siteKey));
  const response=new Response(JSON.stringify({
    ok:true,enabled,...(enabled?{turnstileSiteKey:siteKey}:{})
  }),{
    status:200,headers:{'content-type':'application/json; charset=utf-8','cache-control':'no-store'}
  });
  return applyPublicApiCors(response,request,env,{methods:'GET, OPTIONS',headers:'content-type'});
}
