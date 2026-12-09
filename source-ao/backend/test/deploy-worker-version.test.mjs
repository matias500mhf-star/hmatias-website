import test from 'node:test';
import assert from 'node:assert/strict';
import {buildWorkerDeploymentPayload,deployWorkerVersion} from '../scripts/deploy-worker-version.mjs';

const version='f959ac8a-2825-439c-b098-a9df085b3df1';

test('builds a single-version 100 percent Cloudflare deployment',()=>{
  const payload=buildWorkerDeploymentPayload(version,'Rollback rehearsal baseline');
  assert.equal(payload.strategy,'percentage');
  assert.deepEqual(payload.versions,[{version_id:version,percentage:100}]);
  assert.equal(payload.annotations['workers/message'],'Rollback rehearsal baseline');
  assert.deepEqual(Object.keys(payload.annotations),['workers/message']);
});

test('accepts Cloudflare version response IDs in snake_case or camelCase',async()=>{
  const result=await deployWorkerVersion({
    accountId:'account-id',
    token:'secret-token',
    workerName:'source-ao-api-staging',
    versionId:version,
    message:'Rollback rehearsal baseline',
    retryDelaysMs:[],
    fetchImpl:async()=>new Response(JSON.stringify({
      success:true,
      result:{id:'deployment-id',versions:[{versionId:version,percentage:100}]}
    }),{status:200,headers:{'content-type':'application/json'}})
  });
  assert.equal(result.versionId,version);
  assert.equal(result.percentage,100);
});

test('posts directly to the Worker deployments API with force=true',async()=>{
  let request;
  const result=await deployWorkerVersion({
    accountId:'account-id',
    token:'secret-token',
    workerName:'source-ao-api-staging',
    versionId:version,
    message:'Rollback rehearsal baseline',
    retryDelaysMs:[],
    fetchImpl:async(url,options)=>{
      request={url:String(url),options};
      return new Response(JSON.stringify({
        success:true,
        result:{id:'deployment-id',versions:[{version_id:version,percentage:100}]}
      }),{status:200,headers:{'content-type':'application/json'}});
    }
  });
  assert.match(request.url,/workers\/scripts\/source-ao-api-staging\/deployments\?force=true$/);
  assert.equal(request.options.method,'POST');
  assert.equal(request.options.headers.authorization,'Bearer secret-token');
  assert.deepEqual(JSON.parse(request.options.body).versions,[{version_id:version,percentage:100}]);
  assert.equal(result.deploymentId,'deployment-id');
  assert.equal(result.versionId,version);
  assert.equal(result.percentage,100);
});

test('reads the created deployment back when the create response omits versions',async()=>{
  const calls=[];
  const result=await deployWorkerVersion({
    accountId:'account-id',
    token:'secret-token',
    workerName:'source-ao-api-staging',
    versionId:version,
    message:'Rollback rehearsal baseline',
    retryDelaysMs:[],
    fetchImpl:async(url,options)=>{
      calls.push({url:String(url),method:options.method});
      if(options.method==='POST'){
        return new Response(JSON.stringify({
          success:true,
          result:{id:'deployment-readback-id',versions:[]}
        }),{status:200,headers:{'content-type':'application/json'}});
      }
      return new Response(JSON.stringify({
        success:true,
        result:{id:'deployment-readback-id',versions:[{version_id:version,percentage:100}]}
      }),{status:200,headers:{'content-type':'application/json'}});
    }
  });
  assert.equal(calls.length,2);
  assert.equal(calls[0].method,'POST');
  assert.equal(calls[1].method,'GET');
  assert.match(calls[1].url,/deployments\/deployment-readback-id$/);
  assert.equal(result.verifiedBy,'deployment-read-back');
  assert.equal(result.versionId,version);
});

test('does not pass rollback when deployment read-back reports less than 100 percent',async()=>{
  await assert.rejects(()=>deployWorkerVersion({
    accountId:'account-id',
    token:'secret-token',
    workerName:'source-ao-api-staging',
    versionId:version,
    message:'Rollback rehearsal baseline',
    retryDelaysMs:[],
    fetchImpl:async(url,options)=>{
      if(options.method==='POST'){
        return new Response(JSON.stringify({
          success:true,
          result:{id:'deployment-readback-id',versions:[]}
        }),{status:200,headers:{'content-type':'application/json'}});
      }
      return new Response(JSON.stringify({
        success:true,
        result:{id:'deployment-readback-id',versions:[{version_id:version,percentage:90}]}
      }),{status:200,headers:{'content-type':'application/json'}});
    }
  }),/read-back did not confirm the requested version at 100% traffic/);
});

test('retries only transient Cloudflare version lookup 100146 responses',async()=>{
  let calls=0;
  const result=await deployWorkerVersion({
    accountId:'account-id',
    token:'secret-token',
    workerName:'source-ao-web-staging',
    versionId:version,
    message:'Rollback rehearsal baseline',
    retryDelaysMs:[0,0],
    fetchImpl:async()=>{
      calls++;
      if(calls<3){
        return new Response(JSON.stringify({
          success:false,
          errors:[{code:100146,message:'The requested Worker version could not be found'}]
        }),{status:404,headers:{'content-type':'application/json'}});
      }
      return new Response(JSON.stringify({
        success:true,
        result:{id:'deployment-id',versions:[{version_id:version,percentage:100}]}
      }),{status:200,headers:{'content-type':'application/json'}});
    }
  });
  assert.equal(calls,3);
  assert.equal(result.attempt,3);
});

test('does not retry unrelated Cloudflare failures',async()=>{
  let calls=0;
  await assert.rejects(()=>deployWorkerVersion({
    accountId:'account-id',
    token:'secret-token',
    workerName:'source-ao-api-staging',
    versionId:version,
    message:'Rollback rehearsal baseline',
    retryDelaysMs:[0,0],
    fetchImpl:async()=>{
      calls++;
      return new Response(JSON.stringify({
        success:false,
        errors:[{code:10000,message:'Authentication error'}]
      }),{status:403,headers:{'content-type':'application/json'}});
    }
  }),/Authentication error/);
  assert.equal(calls,1);
});

test('rejects malformed version IDs and deployment responses',async()=>{
  assert.throws(()=>buildWorkerDeploymentPayload('not-a-uuid','Rollback'),/valid Worker version UUID/);
  await assert.rejects(()=>deployWorkerVersion({
    accountId:'account-id',
    token:'secret-token',
    workerName:'source-ao-api-staging',
    versionId:version,
    message:'Rollback rehearsal baseline',
    retryDelaysMs:[],
    fetchImpl:async()=>new Response(JSON.stringify({
      success:true,
      result:{id:'deployment-id',versions:[{version_id:version,percentage:90}]}
    }),{status:200,headers:{'content-type':'application/json'}})
  }),/did not confirm the requested version at 100%/);
});
