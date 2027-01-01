import {readFileSync,appendFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {
  getWorkerVersionReleaseSha,
  resolveDeployableVersion
} from './deploy-worker-version.mjs';

function deploymentList(payload){
  if(Array.isArray(payload)) return payload;
  if(Array.isArray(payload?.deployments)) return payload.deployments;
  if(Array.isArray(payload?.result?.deployments)) return payload.result.deployments;
  if(Array.isArray(payload?.result)) return payload.result;
  throw new Error('Cloudflare deployment response has no deployments array');
}

export function selectActiveWorkerVersion(payload,workerName='Worker'){
  const entries=deploymentList(payload)
    .map(deployment=>({
      deployment,
      createdOn:String(deployment?.created_on||''),
      createdAt:Date.parse(deployment?.created_on||'')
    }))
    .filter(entry=>Number.isFinite(entry.createdAt));

  if(!entries.length){
    throw new Error(`No valid created_on timestamp found for ${workerName} deployments`);
  }

  entries.sort((a,b)=>b.createdAt-a.createdAt);
  const latest=entries[0].deployment;
  const versions=Array.isArray(latest?.versions)?latest.versions:[];
  const total=versions.reduce((sum,version)=>sum+Number(version?.percentage||0),0);
  const fullTraffic=versions.filter(version=>Math.abs(Number(version?.percentage||0)-100)<0.000001);

  if(Math.abs(total-100)>0.001||fullTraffic.length!==1){
    throw new Error(
      `Latest ${workerName} deployment (${latest?.id||'unknown'}) is not a single 100% version; refusing unsafe rollback baseline`
    );
  }

  const versionId=fullTraffic[0]?.version_id||fullTraffic[0]?.versionId;
  if(typeof versionId!=='string'||!versionId.trim()){
    throw new Error(`Latest ${workerName} deployment has no version_id`);
  }

  return {
    deploymentId:latest.id||null,
    createdOn:entries[0].createdOn,
    versionId
  };
}

/**
 * Verify the selected active version is still rollback-deployable before the
 * workflow performs any staging writes. If it has aged out, resolve only to a
 * deployable version carrying the same full release SHA.
 */
export async function resolveActiveWorkerBaseline({
  payload,workerName,accountId,token,fetchImpl=fetch
}){
  const selected=selectActiveWorkerVersion(payload,workerName);
  const releaseSha=await getWorkerVersionReleaseSha({
    accountId,token,workerName,versionId:selected.versionId,fetchImpl
  });
  const deployableVersionId=await resolveDeployableVersion({
    accountId,token,workerName,versionId:selected.versionId,releaseSha,
    minimumHeadroom:15,fetchImpl
  });
  return {
    ...selected,
    versionId:deployableVersionId,
    releaseSha:releaseSha||''
  };
}

async function main(){
  const [apiPath,webPath,githubEnv]=process.argv.slice(2);
  if(!apiPath||!webPath||!githubEnv){
    throw new Error('Usage: node scripts/select-worker-baseline.mjs <api-json> <web-json> <github-env>');
  }

  const accountId=process.env.CLOUDFLARE_ACCOUNT_ID||'';
  const token=process.env.CLOUDFLARE_API_TOKEN||'';
  if(!accountId.trim()||!token.trim()){
    throw new Error('CLOUDFLARE_ACCOUNT_ID and CLOUDFLARE_API_TOKEN are required to preflight rollback baselines');
  }

  const api=await resolveActiveWorkerBaseline({
    payload:JSON.parse(readFileSync(apiPath,'utf8')),
    workerName:'source-ao-api-staging',
    accountId,token
  });
  const web=await resolveActiveWorkerBaseline({
    payload:JSON.parse(readFileSync(webPath,'utf8')),
    workerName:'source-ao-web-staging',
    accountId,token
  });

  appendFileSync(
    githubEnv,
    [
      `SOURCE_AO_BASELINE_API_VERSION=${api.versionId}`,
      `SOURCE_AO_BASELINE_WEB_VERSION=${web.versionId}`,
      `SOURCE_AO_BASELINE_API_RELEASE_SHA=${api.releaseSha}`,
      `SOURCE_AO_BASELINE_WEB_RELEASE_SHA=${web.releaseSha}`
    ].join('\n')+'\n'
  );

  console.log(`Selected deployable API baseline ${api.deploymentId||'unknown'} at ${api.createdOn}: version ${api.versionId}; release SHA ${api.releaseSha||'unavailable'}`);
  console.log(`Selected deployable web baseline ${web.deploymentId||'unknown'} at ${web.createdOn}: version ${web.versionId}; release SHA ${web.releaseSha||'unavailable'}`);
}

if(process.argv[1]&&fileURLToPath(import.meta.url)===resolve(process.argv[1])){
  await main();
}
