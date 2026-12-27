import {writeFile} from 'node:fs/promises';
import {assertNonProductionHttpsTarget,assertStagingApiTarget,parseStagingAdditionalOrigins} from './staging-target-guards.mjs';

const d1=(process.env.SOURCE_AO_STAGING_D1_ID||'').trim();
const origin=(process.env.SOURCE_AO_STAGING_PUBLIC_ORIGIN||'').trim();
const webOrigin=(process.env.SOURCE_AO_STAGING_WEB_ORIGIN||'').trim();
const additionalOriginsRaw=(process.env.SOURCE_AO_STAGING_ADDITIONAL_ORIGINS||'').trim();
const websiteLeadsTurnstileSiteKey=(process.env.WEBSITE_LEADS_TURNSTILE_SITE_KEY||'').trim();
const zohoAccountId=(process.env.ZOHO_ACCOUNT_ID||'').trim();
// The validation token is created only inside the protected staging workflow.
// Preserve it when the runtime config is regenerated during Turnstile restoration.
const pilotAdminApiToken=process.env.SOURCE_AO_PILOT_TOKEN||'';

if(!/^[0-9a-f-]{32,40}$/i.test(d1)){
  console.error('SOURCE_AO_STAGING_D1_ID is missing or invalid');
  process.exit(2);
}

if(!/^[0-9]{6,24}$/.test(zohoAccountId)){
  console.error('ZOHO_ACCOUNT_ID is missing or invalid');
  process.exit(2);
}

if(!/^[0-9A-Za-z_-]{8,180}$/.test(websiteLeadsTurnstileSiteKey)){
  console.error('WEBSITE_LEADS_TURNSTILE_SITE_KEY is missing or invalid');
  process.exit(2);
}

if(pilotAdminApiToken&&!/^[a-f0-9]{64}$/i.test(pilotAdminApiToken)){
  console.error('SOURCE_AO_PILOT_TOKEN has an invalid staging validation-token format');
  process.exit(2);
}

try{
  assertStagingApiTarget(process.env.SOURCE_AO_API_BASE,'SOURCE_AO_API_BASE');
}catch(error){
  console.error(error instanceof Error?error.message:'Invalid staging API origin');
  process.exit(2);
}

let parsedOrigin,parsedWebOrigin,additionalOrigins;
try{
  parsedOrigin=assertNonProductionHttpsTarget(origin,'SOURCE_AO_STAGING_PUBLIC_ORIGIN');
  parsedWebOrigin=assertNonProductionHttpsTarget(webOrigin,'SOURCE_AO_STAGING_WEB_ORIGIN');
  if(parsedOrigin.origin===parsedWebOrigin.origin)throw new Error('SOURCE_AO_STAGING_WEB_ORIGIN must be different from the Cloudflare Pages preview origin.');
  additionalOrigins=parseStagingAdditionalOrigins(additionalOriginsRaw);
  if(additionalOrigins.includes(parsedOrigin.origin)||additionalOrigins.includes(parsedWebOrigin.origin)){
    throw new Error('SOURCE_AO_STAGING_ADDITIONAL_ORIGINS must not repeat the primary or web Worker origin.');
  }
}catch(error){
  console.error(error instanceof Error?error.message:'Invalid staging public origin');
  process.exit(2);
}

const config={
  $schema:'node_modules/wrangler/config-schema.json',
  name:'source-ao-api-staging',
  main:'src/router.js',
  compatibility_date:'2026-09-22',
  triggers:{crons:['*/15 * * * *','17 2 * * *']},
  observability:{logs:{enabled:true,head_sampling_rate:0.1}},
  d1_databases:[{
    binding:'SOURCE_AO_DB',
    database_name:'source-ao-staging',
    database_id:d1,
    migrations_dir:'migrations'
  }],
  vars:{
    PUBLIC_ORIGIN:origin,
    SOURCE_AO_STAGING_WEB_ORIGIN:webOrigin,
    SOURCE_AO_STAGING_ADDITIONAL_ORIGINS:additionalOrigins.join(','),
    SOURCE_AO_ENV:'staging',
    SOURCE_AO_RELEASE:process.env.GITHUB_SHA||'source-ao-v1',
    CONTACT_RETENTION_DAYS:'30',
    SOURCE_AO_AI_PILOT_ENABLED:'true',
    // Staging-only allowance for repeated QA runs; the backend hard cap remains 10.
    SOURCE_AO_DISCOVERY_DAILY_LIMIT:'10',
    WEBSITE_LEAD_INTAKE_ENABLED:'true',
    WEBSITE_LEADS_TURNSTILE_SITE_KEY:websiteLeadsTurnstileSiteKey,
    ...(pilotAdminApiToken?{PILOT_ADMIN_API_TOKEN:pilotAdminApiToken}:{}),
    ZOHO_ACCOUNT_ID:zohoAccountId,
    ZOHO_ACCOUNTS_BASE_URL:'https://accounts.zoho.com',
    ZOHO_MAIL_API_BASE_URL:'https://mail.zoho.com',
    SOURCE_AO_ALERT_FROM:'geral@comercialhmatiasps.com',
    SOURCE_AO_ALERT_TO:'geral@comercialhmatiasps.com',
    ZOHO_MAIL_WEBHOOK_ENABLED:'true',
    ZOHO_MAIL_WEBHOOK_TO:'geral@comercialhmatiasps.com'
  }
};

await writeFile('wrangler.staging.runtime.jsonc',JSON.stringify(config,null,2)+'\n',{mode:0o600});
console.log('Generated protected staging config for source-ao-api-staging');
