import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildWorkerDeploymentPayload,
  deployWorkerVersion,
  resolveDeployableVersion,
  getWorkerVersionReleaseSha
} from '../scripts/deploy-worker-version.mjs';

const version='f959ac8a-2825-439c-b098-a9df085b3df1';
const replacement='c7d1c36e-2f85-4e96-bec5-f6caa59c8143';
const releaseSha='45769594bbe3c50ec296871df82ba0b2243cc9f7';
const base='https://api.cloudflare.com/client/v4/accounts/account-id/workers/workers/source-ao-api-staging/versions';

const json=(payload,status=200)=>new Response(JSON.stringify(payload),{
  status,headers:{'content-type':'application/json'}
});
const versions=(items)=>json({success:true,result:items});

test('builds a single-version 100 percent Cloudflare deployment',()=>{
  const payload=buildWorkerDeploymentPayload(version,'Rollback rehearsal baseline');
  assert.equal(payload.strategy,'percentage');
  assert.deepEqual(payload.versions,[{version_id:version,percentage:100}]);
  assert.equal(payload.annotations['workers/message'],'Rollback rehearsal baseline');
  assert.deepEqual(Object.keys(payload.annotations),['workers/message']);
});

test('preflights the current deployable version before posting a deployment',async()=>{
  const calls=[];
  const result=await deployWorkerVersion({
    accountId:'account-id',token:'secret-token',workerName:'source-ao-api-staging',
    versionId:version,message:'Rollback rehearsal baseline',retryDelaysMs:[],
    fetchImpl:async(url,options)=>{
      calls.push({url:String(url),method:options.method});
      if(options.method==='GET') return versions([{id:version,number:100,annotations:{'workers/message':`commit=${releaseSha}`} }]);
      return json({success:true,result:{id:'deployment-id',versions:[{version_id:version,percentage:100}]}});
    }
  });
  assert.equal(calls.length,2);
  assert.equal(calls[0].url,`${base}?page=1&per_page=100`);
  assert.equal(calls[0].method,'GET');
  assert.equal(calls[1].method,'POST');
  assert.match(calls[1].url,/workers\/scripts\/source-ao-api-staging\/deployments\?force=true$/);
  assert.equal(result.versionId,version);
  assert.equal(result.percentage,100);
});

test('resolves an aged-out pinned version to the newest deployable version for the same commit',async()=>{
  let postedBody;
  const result=await deployWorkerVersion({
    accountId:'account-id',token:'secret-token',workerName:'source-ao-api-staging',
    versionId:version,releaseSha,message:'Rollback rehearsal baseline',retryDelaysMs:[],
    fetchImpl:async(url,options)=>{
      if(options.method==='GET') return versions([
        {id:replacement,number:150,annotations:{'workers/message':`HMATIAS staging commit ${releaseSha}`}},
        {id:'1d1a5a1c-42ef-4a49-a5d8-9ee2b68a3f01',number:149,annotations:{'workers/message':'unrelated release'}}
      ]);
      postedBody=JSON.parse(options.body);
      return json({success:true,result:{id:'deployment-id',versions:[{version_id:replacement,percentage:100}]}});
    }
  });
  assert.deepEqual(postedBody.versions,[{version_id:replacement,percentage:100}]);
  assert.equal(result.requestedVersionId,version);
  assert.equal(result.versionId,replacement);
});

test('reads the pinned version annotation when it has aged out of the deployable window',async()=>{
  const calls=[];
  const resolved=await resolveDeployableVersion({
    accountId:'account-id',token:'secret-token',workerName:'source-ao-api-staging',
    versionId:version,
    fetchImpl:async(url,options)=>{
      calls.push({url:String(url),method:options.method});
      if(String(url)===base+'?page=1&per_page=100'){
        return versions([{id:replacement,number:150,annotations:{'workers/message':`commit=${releaseSha}`}}]);
      }
      return json({success:true,result:{id:version,annotations:{'workers/message':`HMATIAS release ${releaseSha}`}}});
    }
  });
  assert.equal(resolved,replacement);
  assert.equal(calls.length,2);
  assert.match(calls[1].url,new RegExp(`/versions/${version}$`));
});

test('returns the commit SHA from Worker version annotations',async()=>{
  const sha=await getWorkerVersionReleaseSha({
    accountId:'account-id',token:'secret-token',workerName:'source-ao-api-staging',
    versionId:version,
    fetchImpl:async()=>json({success:true,result:{
      id:version,annotations:{'workers/message':`HMATIAS staging release commit=${releaseSha}`}
    }})
  });
  assert.equal(sha,releaseSha);
});

test('fails before POST when the pinned version and its release commit are unavailable',async()=>{
  let posts=0;
  await assert.rejects(()=>deployWorkerVersion({
    accountId:'account-id',token:'secret-token',workerName:'source-ao-api-staging',
    versionId:version,message:'Rollback rehearsal baseline',retryDelaysMs:[],
    fetchImpl:async(url,options)=>{
      if(options.method==='POST'){posts++;return json({success:true,result:{id:'unexpected',versions:[{version_id:version,percentage:100}]}});}
      if(String(url)===base+'?page=1&per_page=100') return versions([{id:replacement,number:150,annotations:{'workers/message':'unrelated release'}}]);
      return json({success:false,errors:[{code:10007,message:'Version not found'}]},404);
    }
  }),/no readable full commit SHA annotation/);
  assert.equal(posts,0);
});

test('reads the created deployment back when the create response omits versions',async()=>{
  const calls=[];
  const result=await deployWorkerVersion({
    accountId:'account-id',token:'secret-token',workerName:'source-ao-api-staging',
    versionId:version,message:'Rollback rehearsal baseline',retryDelaysMs:[],
    fetchImpl:async(url,options)=>{
      calls.push({url:String(url),method:options.method});
      if(String(url)===base+'?page=1&per_page=100') return versions([{id:version,number:100}]);
      if(options.method==='POST') return json({success:true,result:{id:'deployment-readback-id',versions:[]}});
      return json({success:true,result:{id:'deployment-readback-id',versions:[{version_id:version,percentage:100}]}});
    }
  });
  assert.equal(calls.length,3);
  assert.equal(calls[0].method,'GET');
  assert.equal(calls[1].method,'POST');
  assert.equal(calls[2].method,'GET');
  assert.equal(result.verifiedBy,'deployment-read-back');
  assert.equal(result.versionId,version);
});

test('does not pass rollback when deployment read-back reports less than 100 percent',async()=>{
  await assert.rejects(()=>deployWorkerVersion({
    accountId:'account-id',token:'secret-token',workerName:'source-ao-api-staging',
    versionId:version,message:'Rollback rehearsal baseline',retryDelaysMs:[],
    fetchImpl:async(url,options)=>{
      if(String(url)===base+'?page=1&per_page=100') return versions([{id:version,number:100}]);
      if(options.method==='POST') return json({success:true,result:{id:'deployment-readback-id',versions:[]}});
      return json({success:true,result:{id:'deployment-readback-id',versions:[{version_id:version,percentage:90}]}});
    }
  }),/read-back did not confirm the resolved version at 100% traffic/);
});

test('retries only transient Cloudflare version lookup 100146 responses',async()=>{
  let posts=0;
  const result=await deployWorkerVersion({
    accountId:'account-id',token:'secret-token',workerName:'source-ao-web-staging',
    versionId:version,message:'Rollback rehearsal baseline',retryDelaysMs:[0,0],
    fetchImpl:async(url,options)=>{
      if(String(url)===base.replace('source-ao-api-staging','source-ao-web-staging')+'?page=1&per_page=100'){
        return versions([{id:version,number:100}]);
      }
      posts++;
      if(posts<3) return json({success:false,errors:[{code:100146,message:'The requested Worker version could not be found'}]},404);
      return json({success:true,result:{id:'deployment-id',versions:[{version_id:version,percentage:100}]}});
    }
  });
  assert.equal(posts,3);
  assert.equal(result.attempt,3);
});

test('does not retry permanent 10210 errors from Cloudflare',async()=>{
  let posts=0;
  await assert.rejects(()=>deployWorkerVersion({
    accountId:'account-id',token:'secret-token',workerName:'source-ao-api-staging',
    versionId:version,message:'Rollback rehearsal baseline',retryDelaysMs:[0,0],
    fetchImpl:async(url,options)=>{
      if(String(url)===base+'?page=1&per_page=100') return versions([{id:version,number:100}]);
      posts++;
      return json({success:false,errors:[{code:10210,message:'Invalid deployment: Version not found'}]},400);
    }
  }),/rejected .* with 10210 after preflight/);
  assert.equal(posts,1);
});

test('does not retry unrelated Cloudflare failures',async()=>{
  let posts=0;
  await assert.rejects(()=>deployWorkerVersion({
    accountId:'account-id',token:'secret-token',workerName:'source-ao-api-staging',
    versionId:version,message:'Rollback rehearsal baseline',retryDelaysMs:[0,0],
    fetchImpl:async(url,options)=>{
      if(String(url)===base+'?page=1&per_page=100') return versions([{id:version,number:100}]);
      posts++;
      return json({success:false,errors:[{code:10000,message:'Authentication error'}]},403);
    }
  }),/Authentication error/);
  assert.equal(posts,1);
});

test('rejects malformed version IDs, invalid commit SHAs and invalid deployment responses',async()=>{
  assert.throws(()=>buildWorkerDeploymentPayload('not-a-uuid','Rollback'),/valid Worker version UUID/);
  await assert.rejects(()=>resolveDeployableVersion({
    accountId:'account-id',token:'secret-token',workerName:'source-ao-api-staging',
    versionId:version,releaseSha:'not-a-sha',
    fetchImpl:async()=>versions([{id:replacement,number:150}])
  }),/full 40-character Git commit SHA/);
  await assert.rejects(()=>deployWorkerVersion({
    accountId:'account-id',token:'secret-token',workerName:'source-ao-api-staging',
    versionId:version,message:'Rollback rehearsal baseline',retryDelaysMs:[],
    fetchImpl:async(url,options)=>{
      if(String(url)===base+'?page=1&per_page=100') return versions([{id:version,number:100}]);
      return json({success:true,result:{id:'deployment-id',versions:[{version_id:version,percentage:90}]}});
    }
  }),/read-back did not confirm the resolved version at 100%/);
});


test('uses same-commit version with safe headroom when the pinned version is near the 100-version boundary',async()=>{
  const records=Array.from({length:100},(_,index)=>({
    id:`00000000-0000-4000-8000-${String(index+1).padStart(12,'0')}`,
    number:200-index,
    annotations:{'workers/message':'unrelated commit'}
  }));
  records[20]={id:replacement,number:180,annotations:{'workers/message':`HMATIAS release ${releaseSha}`}};
  records[90]={id:version,number:110,annotations:{'workers/message':`HMATIAS release ${releaseSha}`}};
  const resolved=await resolveDeployableVersion({
    accountId:'account-id',token:'secret-token',workerName:'source-ao-api-staging',
    versionId:version,releaseSha,minimumHeadroom:15,
    fetchImpl:async()=>versions(records)
  });
  assert.equal(resolved,replacement);
});

test('blocks a baseline without the required headroom before staging deployment',async()=>{
  const records=Array.from({length:100},(_,index)=>({
    id:`00000000-0000-4000-8000-${String(index+1).padStart(12,'0')}`,
    number:200-index,
    annotations:{'workers/message':'unrelated commit'}
  }));
  records[90]={id:version,number:110,annotations:{'workers/message':`HMATIAS release ${releaseSha}`}};
  await assert.rejects(()=>resolveDeployableVersion({
    accountId:'account-id',token:'secret-token',workerName:'source-ao-api-staging',
    versionId:version,releaseSha,minimumHeadroom:15,
    fetchImpl:async()=>versions(records)
  }),/15 version slots must be reserved/);
});
