export function allowedConfiguredPublicOrigin(request,env={}) {
  const origin=request.headers.get('origin')||'';
  if(!origin)return null;
  const primary=env.PUBLIC_ORIGIN||'https://comercialhmatiasps.com';
  if(origin===primary)return origin;
  // The official site uses the apex as canonical, but www is also a valid
  // public entry point and is covered by the dedicated Turnstile widget.
  try{
    const configured=new URL(primary);
    const officialHosts=new Set(['comercialhmatiasps.com','www.comercialhmatiasps.com']);
    const requested=new URL(origin);
    if(configured.protocol==='https:'&&configured.port===''&&officialHosts.has(configured.hostname.toLowerCase())&&
      requested.protocol==='https:'&&requested.port===''&&officialHosts.has(requested.hostname.toLowerCase()))return origin;
  }catch{}
  if(env.SOURCE_AO_ENV==='staging'&&typeof env.SOURCE_AO_STAGING_WEB_ORIGIN==='string') {
    try {
      const candidate=new URL(env.SOURCE_AO_STAGING_WEB_ORIGIN);
      if(candidate.protocol==='https:'&&candidate.origin===origin)return origin;
    } catch {}
  }
  return null;
}

export function applyPublicApiCors(response,request,env,{methods='POST, OPTIONS',headers='content-type'}={}) {
  if(!(response instanceof Response))return response;
  const origin=allowedConfiguredPublicOrigin(request,env);
  const nextHeaders=new Headers(response.headers);
  nextHeaders.set('vary','Origin');
  if(origin) {
    nextHeaders.set('access-control-allow-origin',origin);
    nextHeaders.set('access-control-allow-methods',methods);
    nextHeaders.set('access-control-allow-headers',headers);
  } else {
    nextHeaders.delete('access-control-allow-origin');
    nextHeaders.delete('access-control-allow-methods');
    nextHeaders.delete('access-control-allow-headers');
  }
  return new Response(response.body,{status:response.status,statusText:response.statusText,headers:nextHeaders});
}
