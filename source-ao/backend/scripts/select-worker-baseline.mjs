import {readFileSync,appendFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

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

async function main(){
  const [apiPath,webPath,githubEnv]=process.argv.slice(2);
  if(!apiPath||!webPath||!githubEnv){
    throw new Error('Usage: node scripts/select-worker-baseline.mjs <api-json> <web-json> <github-env>');
  }

  const api=selectActiveWorkerVersion(JSON.parse(readFileSync(apiPath,'utf8')),'API Worker');
  const web=selectActiveWorkerVersion(JSON.parse(readFileSync(webPath,'utf8')),'web Worker');

  appendFileSync(
    githubEnv,
    `SOURCE_AO_BASELINE_API_VERSION=${api.versionId}\nSOURCE_AO_BASELINE_WEB_VERSION=${web.versionId}\n`
  );

  console.log(`Selected latest API deployment ${api.deploymentId||'unknown'} at ${api.createdOn}: version ${api.versionId}`);
  console.log(`Selected latest web deployment ${web.deploymentId||'unknown'} at ${web.createdOn}: version ${web.versionId}`);
}

if(process.argv[1]&&fileURLToPath(import.meta.url)===resolve(process.argv[1])){
  await main();
}
