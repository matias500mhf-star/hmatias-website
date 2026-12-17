const PRODUCTION_HOSTS = new Set([
  'comercialhmatiasps.com',
  'www.comercialhmatiasps.com'
]);

export function assertNonProductionHttpsTarget(value, label = 'staging target') {
  let url;
  try {
    url = new URL(String(value || ''));
  } catch {
    throw new Error(`${label} must be a valid absolute URL`);
  }

  if (url.protocol !== 'https:') {
    throw new Error(`${label} must use HTTPS`);
  }

  if (url.username || url.password) {
    throw new Error(`${label} must not embed credentials`);
  }

  const hostname = url.hostname.toLowerCase();
  if (
    PRODUCTION_HOSTS.has(hostname) ||
    hostname.endsWith('.comercialhmatiasps.com')
  ) {
    throw new Error(`${label} must not point to the HMATIAS production domain or its subdomains`);
  }

  return url;
}

export function assertStagingApiTarget(value, label = 'SOURCE_AO_API_BASE') {
  const url = assertNonProductionHttpsTarget(value, label);
  const hostname = url.hostname.toLowerCase();
  const allowedHost = /^source-ao-api-staging\.[a-z0-9-]+\.workers\.dev$/.test(hostname);

  if (
    !allowedHost ||
    url.port ||
    url.pathname !== '/' ||
    url.search ||
    url.hash
  ) {
    throw new Error(
      `${label} must use the isolated source-ao-api-staging.<account-subdomain>.workers.dev origin`
    );
  }

  return url;
}

export function parseStagingAdditionalOrigins(value) {
  const source=String(value||'').trim();
  if(!source)return [];
  const entries=source.split(',').map(entry=>entry.trim());
  if(entries.some(entry=>!entry))throw new Error('SOURCE_AO_STAGING_ADDITIONAL_ORIGINS contains an empty origin');

  const origins=entries.map((entry,index)=>{
    const url=assertNonProductionHttpsTarget(entry,'SOURCE_AO_STAGING_ADDITIONAL_ORIGINS['+index+']');
    if(url.port||url.pathname!=='/'||url.search||url.hash||url.origin!==entry){
      throw new Error('SOURCE_AO_STAGING_ADDITIONAL_ORIGINS['+index+'] must be an exact HTTPS origin without path, port, credentials, query or fragment');
    }
    return url.origin;
  });
  if(new Set(origins).size!==origins.length)throw new Error('SOURCE_AO_STAGING_ADDITIONAL_ORIGINS must not contain duplicate origins');
  return origins;
}

export function assertStagingReadiness(readiness) {
  if (
    readiness?.ok !== true ||
    readiness?.ready !== true ||
    readiness?.environment !== 'staging'
  ) {
    throw new Error('Configured Source AO API target did not confirm ok=true, ready=true and environment=staging');
  }
  return true;
}
