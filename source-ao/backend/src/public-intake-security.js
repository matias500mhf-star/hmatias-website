import {allowedConfiguredPublicOrigin,applyPublicApiCors} from './public-cors.js';

const TURNSTILE_TEST_SITE_KEY='1x00000000000000000000AA';
const TURNSTILE_TEST_SECRET_KEY='1x0000000000000000000000000000000AA';

/**
 * Shared server-side Cloudflare Turnstile verification for public SOURCE AO
 * intake routes. The calling route must validate its allowed Origin before
 * calling this helper. Challenge tokens are never stored.
 *
 * Cloudflare's documented dummy keys are accepted only while an explicit
 * test-mode binding is enabled on the isolated Staging Worker. Production
 * always requires the hostname returned by Siteverify to match the request.
 */
export async function verifyPublicTurnstile(request,env,token,{fetchFn=fetch}={}) {
  const responseToken=typeof token==='string'?token.trim():'';
  const secret=typeof env?.WEBSITE_LEADS_TURNSTILE_SECRET==='string'
    ?env.WEBSITE_LEADS_TURNSTILE_SECRET.trim():'';
  const origin=request.headers.get('origin')||'';
  const isStaging=env?.SOURCE_AO_ENV==='staging';
  const stagingTestModeRequested=isStaging&&env?.SOURCE_AO_STAGING_TURNSTILE_TEST_MODE==='true';
  const testSiteKeyMatches=env?.WEBSITE_LEADS_TURNSTILE_SITE_KEY===TURNSTILE_TEST_SITE_KEY;
  const testSecretMatches=secret===TURNSTILE_TEST_SECRET_KEY;
  const stagingDummyKeysEnabled=stagingTestModeRequested&&testSiteKeyMatches&&testSecretMatches;
  const diagnostic=(stage,details={})=>{
    if(!isStaging)return;
    console.warn(JSON.stringify({
      type:'source_ao_turnstile_diagnostic',
      stage,
      stagingTestModeRequested,
      testSiteKeyMatches,
      testSecretMatches,
      stagingDummyKeysEnabled,
      ...details
    }));
  };

  if(!responseToken||responseToken.length>2048||!secret){
    diagnostic('invalid_input',{
      tokenPresent:Boolean(responseToken),
      tokenLengthValid:responseToken.length>0&&responseToken.length<=2048,
      secretConfigured:Boolean(secret)
    });
    return false;
  }

  let expectedHost='';
  try{
    const parsed=new URL(origin);
    if(parsed.protocol!=='https:'){
      diagnostic('invalid_origin_protocol');
      return false;
    }
    expectedHost=parsed.hostname.toLowerCase();
  }catch{
    diagnostic('invalid_origin');
    return false;
  }
  if(!expectedHost){
    diagnostic('missing_origin_host');
    return false;
  }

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
    if(!response.ok){
      diagnostic('siteverify_http_error',{httpStatus:response.status,expectedHost});
      return false;
    }
    const confirmation=await response.json();
    if(confirmation?.success!==true||typeof confirmation.hostname!=='string'){
      diagnostic('siteverify_rejected',{
        success:confirmation?.success===true,
        errorCodes:Array.isArray(confirmation?.['error-codes'])?confirmation['error-codes'].slice(0,8):[],
        expectedHost
      });
      return false;
    }
    const verifiedHost=confirmation.hostname.toLowerCase();
    const accepted=verifiedHost===expectedHost||(stagingDummyKeysEnabled&&verifiedHost==='example.com');
    if(!accepted){
      diagnostic('hostname_mismatch',{expectedHost,verifiedHost});
      return false;
    }
    if(isStaging&&stagingTestModeRequested){
      console.info(JSON.stringify({type:'source_ao_turnstile_diagnostic',stage:'accepted',stagingDummyKeysEnabled,verifiedHost}));
    }
    return true;
  }catch(error){
    diagnostic('siteverify_exception',{errorName:error instanceof Error?error.name:'unknown_error'});
    return false;
  }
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
