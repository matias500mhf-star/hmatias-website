const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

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
  fetchImpl=fetch,
  retryDelaysMs=[2000,4000,6000,8000,10000]
}){
  if(typeof accountId!=='string'||!accountId.trim()) throw new Error('CLOUDFLARE_ACCOUNT_ID is required');
  if(typeof token!=='string'||!token.trim()) throw new Error('CLOUDFLARE_API_TOKEN is required');
  if(typeof workerName!=='string'||!/^[a-zA-Z0-9_-]{1,128}$/.test(workerName)) throw new Error('Invalid Worker name');
  const payload=buildWorkerDeploymentPayload(versionId,message);
  const url=new URL(
    `https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(accountId)}/workers/scripts/${encodeURIComponent(workerName)}/deployments`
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

      // The create endpoint may return the deployment ID before embedding its
      // versions in the response. Read the deployment back before declaring success.
      if(!deployed.length&&deploymentId){
        const basePath=url.pathname.endsWith('/')?url.pathname.slice(0,-1):url.pathname;
        const readBackUrl=new URL(`${url.origin}${basePath}/${encodeURIComponent(deploymentId)}`);
        const readBack=await fetchImpl(readBackUrl,{
          method:'GET',
          headers:{
            authorization:`Bearer ${token}`,
            accept:'application/json'
          }
        });
        const readBackResult=await readBack.json().catch(()=>null);
        if(readBack.ok&&readBackResult?.success===true){
          deployed=Array.isArray(readBackResult?.result?.versions)?readBackResult.result.versions:[];
          verifiedBy='deployment-read-back';
        }
      }

      const matching=deployed.some(v=>{
        const returnedVersion=String(v?.version_id??v?.versionId??'').toLowerCase();
        return returnedVersion===versionId.toLowerCase()&&Number(v?.percentage)===100;
      });
      if(!matching){
        console.log(JSON.stringify({
          workerName,
          requestedVersionId:versionId,
          deploymentId,
          verifiedBy,
          returnedVersions:deployed
        },null,2));
        throw new Error('Cloudflare created the deployment but read-back did not confirm the requested version at 100% traffic');
      }
      console.log(JSON.stringify({
        workerName,
        deploymentId,
        confirmedVersionId:versionId,
        percentage:100,
        verifiedBy
      }));
      return {
        workerName,
        deploymentId,
        versionId,
        percentage:100,
        verifiedBy,
        attempt:attempt+1
      };
    }

    const errors=Array.isArray(result?.errors)?result.errors:[];
    const isTransientVersionLookup=errors.some(error=>Number(error?.code)===100146)
      ||String(errors.map(error=>error?.message||'').join(' ')).toLowerCase().includes('version could not be found');
    if(isTransientVersionLookup&&attempt<retryDelaysMs.length){
      await new Promise(resolve=>setTimeout(resolve,retryDelaysMs[attempt]));
      continue;
    }

    const description=errors.map(error=>`${error?.code||'error'}: ${error?.message||'unknown Cloudflare error'}`).join('; ');
    throw new Error(
      `Cloudflare rejected deployment of ${workerName} version ${versionId} (HTTP ${response.status}): ${description||'unspecified API error'}`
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
    message
  });
  console.log(JSON.stringify({ok:true,...result},null,2));
}

if(process.argv[1]&&import.meta.url===new URL(`file://${process.argv[1]}`).href){
  await main();
}
