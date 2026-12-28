const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const RELEASE_SHA=/\b([0-9a-f]{40})\b/i;
const DEPLOYABLE_WINDOW=100;
const API_ROOT='https://api.cloudflare.com/client/v4';

function workerVersions(result){
  if(Array.isArray(result?.result)) return result.result;
  if(Array.isArray(result?.result?.items)) return result.result.items;
  if(Array.isArray(result?.result?.versions)) return result.result.versions;
  return [];
}

function releaseShaFromVersion(version){
  const annotations=version?.annotations||{};
  const metadata=version?.metadata||{};
  const candidates=[
    annotations['workers/message'],annotations['workers/tag'],
    metadata['workers/message'],metadata.message,metadata.tag
  ];
  for(const candidate of candidates){
    const match=String(candidate||'').match(RELEASE_SHA);
    if(match) return match[1].toLowerCase();
  }
  return null;
}

function assertCredentials({accountId,token,workerName}){
  if(typeof accountId!=='string'||!accountId.trim()) throw new Error('CLOUDFLARE_ACCOUNT_ID is required');
  if(typeof token!=='string'||!token.trim()) throw new Error('CLOUDFLARE_API_TOKEN is required');
  if(typeof workerName!=='string'||!/^[a-zA-Z0-9_-]{1,128}$/.test(workerName)) throw new Error('Invalid Worker name');
}

async function readCloudflareJson(fetchImpl,url,token,{allowNotFound=false,context='Cloudflare request'}={}){
  let response;
  try{
    response=await fetchImpl(url,{
      method:'GET',
      headers:{authorization:`Bearer ${token}`,accept:'application/json'}
    });
  }catch(error){
    throw new Error(`${context} failed: ${error instanceof Error?error.message:'network error'}`);
  }
  const result=await response.json().catch(()=>null);
  if(allowNotFound&&response.status===404) return null;
  if(!response.ok||result?.success!==true){
    const errors=Array.isArray(result?.errors)?result.errors:[];
    const description=errors.map(error=>`${error?.code||'error'}: ${error?.message||'unknown Cloudflare error'}`).join('; ');
    throw new Error(`${context} failed (HTTP ${response.status}): ${description||'unspecified Cloudflare API error'}`);
  }
  return result;
}

/**
 * Read the immutable metadata for a specific Worker version.
 * A 404 is tolerated because the version may already have aged out.
 */
export async function getWorkerVersionReleaseSha({
  accountId,token,workerName,versionId,fetchImpl=fetch
}){
  assertCredentials({accountId,token,workerName});
  if(typeof versionId!=='string'||!UUID.test(versionId)) throw new Error('A valid Worker version UUID is required');
  const url=new URL(`${API_ROOT}/accounts/${encodeURIComponent(accountId)}/workers/workers/${encodeURIComponent(workerName)}/versions/${encodeURIComponent(versionId)}`);
  const payload=await readCloudflareJson(fetchImpl,url,token,{
    allowNotFound:true,context:`Could not read metadata for ${workerName} version ${versionId}`
  });
  return payload?releaseShaFromVersion(payload.result):null;
}

async function listDeployableVersions({accountId,token,workerName,fetchImpl=fetch}){
  const url=new URL(`${API_ROOT}/accounts/${encodeURIComponent(accountId)}/workers/workers/${encodeURIComponent(workerName)}/versions`);
  url.searchParams.set('page','1');
  url.searchParams.set('per_page',String(DEPLOYABLE_WINDOW));
  const payload=await readCloudflareJson(fetchImpl,url,token,{
    context:`Could not list versions of ${workerName}`
  });
  const versions=workerVersions(payload);
  // Cloudflare returns the newest versions first. Sorting by the monotonic
  // version number protects against response ordering differences.
  return versions
    .map((version,index)=>({version,index,number:Number(version?.number)}))
    .sort((a,b)=>{
      if(Number.isFinite(a.number)&&Number.isFinite(b.number)&&a.number!==b.number) return b.number-a.number;
      return a.index-b.index;
    })
    .slice(0,DEPLOYABLE_WINDOW)
    .map(entry=>entry.version);
}

/**
 * Resolve a pinned rollback target to one of the 100 most recent deployable
 * versions. If it has aged out, use the newest available version carrying the
 * same full Git commit SHA in its Worker version annotations.
 */
export async function resolveDeployableVersion({
  accountId,token,workerName,versionId,releaseSha,minimumHeadroom=0,fetchImpl=fetch
}){
  assertCredentials({accountId,token,workerName});
  if(typeof versionId!=='string'||!UUID.test(versionId)) throw new Error('A valid Worker version UUID is required');
  if(!Number.isInteger(minimumHeadroom)||minimumHeadroom<0||minimumHeadroom>=DEPLOYABLE_WINDOW){
    throw new Error(`minimumHeadroom must be an integer between 0 and ${DEPLOYABLE_WINDOW-1}`);
  }
  const deployable=await listDeployableVersions({accountId,token,workerName,fetchImpl});
  const wanted=versionId.toLowerCase();
  const safeWindow=DEPLOYABLE_WINDOW-minimumHeadroom;
  const pinnedIndex=deployable.findIndex(version=>String(version?.id??'').toLowerCase()===wanted);

  if(pinnedIndex>=0&&pinnedIndex<safeWindow){
    return versionId;
  }

  let targetSha=releaseSha?String(releaseSha).toLowerCase():null;
  if(targetSha&&!/^[0-9a-f]{40}$/.test(targetSha)){
    throw new Error('WORKER_RELEASE_SHA must be a full 40-character Git commit SHA');
  }
  if(!targetSha){
    targetSha=await getWorkerVersionReleaseSha({accountId,token,workerName,versionId,fetchImpl});
  }

  if(targetSha){
    const match=deployable.find((version,index)=>index<safeWindow&&releaseShaFromVersion(version)===targetSha);
    if(match?.id){
      console.warn(`Pinned ${workerName} version ${versionId} is outside the safe rollback headroom; resolved commit ${targetSha} to available version ${match.id}.`);
      return match.id;
    }
  }

  const reason=pinnedIndex<0
    ? `outside the ${DEPLOYABLE_WINDOW} most recent deployable versions`
    : `inside the deployable window but only ${DEPLOYABLE_WINDOW-1-pinnedIndex} newer-version slots remain`;
  throw new Error(
    `Version ${versionId} of ${workerName} is ${reason}; ${minimumHeadroom} version slots must be reserved for this staging run. `
    +(targetSha
      ? `No deployable version for commit ${targetSha} has sufficient headroom. Re-upload the known-good commit to mint a fresh version before continuing.`
      : 'The original version has no readable full commit SHA annotation. Re-upload the known-good commit with a commit-bearing --message to mint a fresh version before continuing.')
  );
}

export function buildWorkerDeploymentPayload(versionId,message){
  if(typeof versionId!=='string'||!UUID.test(versionId)){
    throw new Error('A valid Worker version UUID is required');
  }
  if(typeof message!=='string'||!message.trim()||message.length>1000){
    throw new Error('A deployment message between 1 and 1000 characters is required');
  }
  return {
    strategy:'percentage',
    versions:[{version_id:versionId,percentage:100}],
    annotations:{
      'workers/message':message
    }
  };
}

export async function deployWorkerVersion({
  accountId,
  token,
  workerName,
  versionId,
  message,
  releaseSha,
  fetchImpl=fetch,
  retryDelaysMs=[2000,4000,6000,8000,10000]
}){
  assertCredentials({accountId,token,workerName});
  const resolvedVersionId=await resolveDeployableVersion({
    accountId,token,workerName,versionId,releaseSha,fetchImpl
  });
  const payload=buildWorkerDeploymentPayload(resolvedVersionId,message);
  const url=new URL(
    `${API_ROOT}/accounts/${encodeURIComponent(accountId)}/workers/scripts/${encodeURIComponent(workerName)}/deployments`
  );
  // force=true is required for intentional rollback when versioned secrets changed.
  url.searchParams.set('force','true');

  for(let attempt=0;attempt<=retryDelaysMs.length;attempt++){
    let response;
    let result;
    try{
      response=await fetchImpl(url,{
        method:'POST',
        headers:{
          authorization:`Bearer ${token}`,
          'content-type':'application/json',
          accept:'application/json'
        },
        body:JSON.stringify(payload)
      });
      result=await response.json().catch(()=>null);
    }catch(error){
      if(attempt<retryDelaysMs.length){
        await new Promise(resolve=>setTimeout(resolve,retryDelaysMs[attempt]));
        continue;
      }
      throw new Error(`Cloudflare deployment request failed: ${error instanceof Error?error.message:'network error'}`);
    }

    if(response.ok&&result?.success===true){
      const deploymentId=result?.result?.id||null;
      let deployed=Array.isArray(result?.result?.versions)?result.result.versions:[];
      let verifiedBy='create-response';

      if(!deployed.length&&deploymentId){
        const basePath=url.pathname.endsWith('/')?url.pathname.slice(0,-1):url.pathname;
        const readBackUrl=new URL(`${url.origin}${basePath}/${encodeURIComponent(deploymentId)}`);
        const readBack=await fetchImpl(readBackUrl,{
          method:'GET',
          headers:{authorization:`Bearer ${token}`,accept:'application/json'}
        });
        const readBackResult=await readBack.json().catch(()=>null);
        if(readBack.ok&&readBackResult?.success===true){
          deployed=Array.isArray(readBackResult?.result?.versions)?readBackResult.result.versions:[];
          verifiedBy='deployment-read-back';
        }
      }

      const matching=deployed.some(version=>{
        const returnedVersion=String(version?.version_id??version?.versionId??'').toLowerCase();
        return returnedVersion===resolvedVersionId.toLowerCase()&&Number(version?.percentage)===100;
      });
      if(!matching){
        console.log(JSON.stringify({
          workerName,
          requestedVersionId:versionId,
          resolvedVersionId,
          deploymentId,
          verifiedBy,
          returnedVersions:deployed
        },null,2));
        throw new Error('Cloudflare created the deployment but read-back did not confirm the resolved version at 100% traffic');
      }
      console.log(JSON.stringify({
        workerName,
        deploymentId,
        requestedVersionId:versionId,
        confirmedVersionId:resolvedVersionId,
        percentage:100,
        verifiedBy
      }));
      return {
        workerName,
        deploymentId,
        requestedVersionId:versionId,
        versionId:resolvedVersionId,
        percentage:100,
        verifiedBy,
        attempt:attempt+1
      };
    }

    const errors=Array.isArray(result?.errors)?result.errors:[];
    if(errors.some(error=>Number(error?.code)===10210)){
      throw new Error(
        `Cloudflare rejected ${workerName} version ${resolvedVersionId} with 10210 after preflight. `
        +'The version may have left the deployable window during this run; refresh the staging baseline before retrying.'
      );
    }

    const isTransientVersionLookup=errors.some(error=>Number(error?.code)===100146)
      ||String(errors.map(error=>error?.message||'').join(' ')).toLowerCase().includes('version could not be found');
    if(isTransientVersionLookup&&attempt<retryDelaysMs.length){
      await new Promise(resolve=>setTimeout(resolve,retryDelaysMs[attempt]));
      continue;
    }

    const description=errors.map(error=>`${error?.code||'error'}: ${error?.message||'unknown Cloudflare error'}`).join('; ');
    throw new Error(
      `Cloudflare rejected deployment of ${workerName} version ${resolvedVersionId} (HTTP ${response.status}): ${description||'unspecified API error'}`
    );
  }

  throw new Error(`Cloudflare did not accept the rollback deployment for ${workerName}`);
}

async function main(){
  const [workerName,versionId,...messageParts]=process.argv.slice(2);
  const message=messageParts.join(' ').trim();
  const result=await deployWorkerVersion({
    accountId:process.env.CLOUDFLARE_ACCOUNT_ID||'',
    token:process.env.CLOUDFLARE_API_TOKEN||'',
    workerName:workerName||'',
    versionId:versionId||'',
    message,
    releaseSha:process.env.WORKER_RELEASE_SHA||undefined
  });
  console.log(JSON.stringify({ok:true,...result},null,2));
}

if(process.argv[1]&&import.meta.url===new URL(`file://${process.argv[1]}`).href){
  await main();
}
