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
  const allowedHost = /^source-ao-api-staging\\.[a-z0-9-]+\\.workers\\.dev$/.test(hostname);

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
