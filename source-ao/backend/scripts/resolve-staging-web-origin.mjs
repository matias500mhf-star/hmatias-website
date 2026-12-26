import {appendFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {assertNonProductionHttpsTarget,assertStagingApiTarget} from './staging-target-guards.mjs';

/**
 * Resolves the isolated Static Assets Worker origin.
 *
 * If an explicit origin is configured it is validated and retained.
 * Otherwise, derive the sibling workers.dev hostname from the dedicated
 * staging API Worker. Unknown/custom API hostnames fail closed.
 */
export function resolveStagingWebOrigin({apiBase,configuredOrigin=''}) {
  let api;
  try {
    api=assertStagingApiTarget(apiBase,'SOURCE_AO_API_BASE');
  } catch (error) {
    throw new Error('A valid HTTPS SOURCE_AO_API_BASE is required to resolve the staging web Worker origin: '+error.message);
  }

  const explicit=String(configuredOrigin||'').trim();
  let webOrigin;
  if(explicit) {
    webOrigin=assertNonProductionHttpsTarget(explicit,'SOURCE_AO_STAGING_WEB_ORIGIN').origin;
  } else {
    const match=api.hostname.match(/^source-ao-api-staging\.([a-z0-9-]+)\.workers\.dev$/i);
    if(!match) {
      throw new Error('SOURCE_AO_STAGING_WEB_ORIGIN is not configured and SOURCE_AO_API_BASE does not use the standard source-ao-api-staging.<account-subdomain>.workers.dev hostname. Set the explicit staging web origin.');
    }
    webOrigin='https://source-ao-web-staging.'+match[1].toLowerCase()+'.workers.dev';
  }

  if(webOrigin===api.origin) {
    throw new Error('SOURCE_AO_STAGING_WEB_ORIGIN must be a distinct Worker origin from SOURCE_AO_API_BASE.');
  }

  return webOrigin;
}

async function main() {
  const apiBase=process.env.SOURCE_AO_API_BASE||'';
  const configuredOrigin=process.env.SOURCE_AO_STAGING_WEB_ORIGIN||'';
  const webOrigin=resolveStagingWebOrigin({apiBase,configuredOrigin});
  const envFile=process.env.GITHUB_ENV;
  if(!envFile) throw new Error('GITHUB_ENV is required to pass the resolved staging web origin to subsequent workflow steps.');
  await appendFile(envFile,'SOURCE_AO_STAGING_WEB_ORIGIN='+webOrigin+'\n',{encoding:'utf8',mode:0o600});
  console.log('Resolved the isolated SOURCE AO staging frontend Worker origin.');
}

if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url) {
  main().catch(error=>{
    console.error(error instanceof Error?error.message:'Could not resolve staging web Worker origin');
    process.exitCode=2;
  });
}
