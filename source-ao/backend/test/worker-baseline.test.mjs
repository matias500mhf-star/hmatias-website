import test from 'node:test';
import assert from 'node:assert/strict';
import {selectActiveWorkerVersion} from '../scripts/select-worker-baseline.mjs';

const deployment=(id,created_on,version_id,percentage=100)=>({
  id,
  created_on,
  versions:[{version_id,percentage}]
});

test('selects the newest active deployment by created_on, not response array order',()=>{
  const older=deployment('deployment-old','2026-12-08T10:00:00.000Z','version-old');
  const latest=deployment('deployment-new','2026-12-09T15:00:00.000Z','version-new');
  const selected=selectActiveWorkerVersion({deployments:[latest,older]},'web Worker');
  assert.equal(selected.deploymentId,'deployment-new');
  assert.equal(selected.versionId,'version-new');
  assert.equal(selected.createdOn,'2026-12-09T15:00:00.000Z');
});

test('supports Wrangler deployment arrays and Cloudflare result.deployments envelopes',()=>{
  const current=deployment('deployment-current','2026-12-09T15:00:00.000Z','version-current');
  assert.equal(selectActiveWorkerVersion([current]).versionId,'version-current');
  assert.equal(selectActiveWorkerVersion({result:{deployments:[current]}}).versionId,'version-current');
});

test('refuses a gradual deployment instead of guessing a rollback version',()=>{
  const split={
    id:'deployment-split',
    created_on:'2026-12-09T15:00:00.000Z',
    versions:[
      {version_id:'version-a',percentage:90},
      {version_id:'version-b',percentage:10}
    ]
  };
  assert.throws(()=>selectActiveWorkerVersion({deployments:[split]}),/not a single 100% version/);
});

test('refuses malformed or missing deployment timestamps',()=>{
  const invalid=deployment('deployment-invalid','not-a-date','version-invalid');
  assert.throws(()=>selectActiveWorkerVersion({deployments:[invalid]}),/No valid created_on timestamp/);
  assert.throws(()=>selectActiveWorkerVersion({deployments:[]}),/No valid created_on timestamp/);
});

test('refuses latest deployment without a version ID',()=>{
  const current={id:'deployment-current',created_on:'2026-12-09T15:00:00.000Z',versions:[{percentage:100}]};
  assert.throws(()=>selectActiveWorkerVersion({deployments:[current]}),/no version_id/);
});

const releaseSha='45769594bbe3c50ec296871df82ba0b2243cc9f7';
const currentVersion='a7a9a7b3-2fc9-4e97-bf5a-e7a1b82f1c12';
const replacementVersion='b1a7a7b3-2fc9-4e97-bf5a-e7a1b82f1c13';

test('preflights and retains the active baseline when it is in the deployable window',async()=>{
  const {resolveActiveWorkerBaseline}=await import('../scripts/select-worker-baseline.mjs');
  const calls=[];
  const selected=await resolveActiveWorkerBaseline({
    payload:{deployments:[deployment('deployment-current','2026-12-09T15:00:00.000Z',currentVersion)]},
    workerName:'source-ao-api-staging',accountId:'account-id',token:'secret-token',
    fetchImpl:async(url)=>{
      const value=String(url);
      calls.push(value);
      if(value.endsWith('/versions/'+currentVersion)){
        return new Response(JSON.stringify({success:true,result:{
          id:currentVersion,annotations:{'workers/message':'HMATIAS staging commit '+releaseSha}
        }}),{status:200,headers:{'content-type':'application/json'}});
      }
      return new Response(JSON.stringify({success:true,result:[{id:currentVersion,number:100}]}),{
        status:200,headers:{'content-type':'application/json'}
      });
    }
  });
  assert.equal(selected.versionId,currentVersion);
  assert.equal(selected.releaseSha,releaseSha);
  assert.equal(calls.length,2);
});

test('resolves an aged-out active baseline to a deployable version from the same commit',async()=>{
  const {resolveActiveWorkerBaseline}=await import('../scripts/select-worker-baseline.mjs');
  const selected=await resolveActiveWorkerBaseline({
    payload:{deployments:[deployment('deployment-old','2026-12-09T15:00:00.000Z',currentVersion)]},
    workerName:'source-ao-web-staging',accountId:'account-id',token:'secret-token',
    fetchImpl:async(url)=>{
      const value=String(url);
      if(value.endsWith('/versions/'+currentVersion)){
        return new Response(JSON.stringify({success:true,result:{
          id:currentVersion,annotations:{'workers/message':'HMATIAS staging commit '+releaseSha}
        }}),{status:200,headers:{'content-type':'application/json'}});
      }
      return new Response(JSON.stringify({success:true,result:[
        {id:replacementVersion,number:151,annotations:{'workers/message':'HMATIAS staging commit '+releaseSha}},
        {id:'1c6d11a0-5e4d-4325-9c91-48b3d8c8f514',number:150,annotations:{'workers/message':'other release'}}
      ]}),{status:200,headers:{'content-type':'application/json'}});
    }
  });
  assert.equal(selected.versionId,replacementVersion);
  assert.equal(selected.releaseSha,releaseSha);
});

test('blocks staging baseline selection when expired version has no known-good deployable equivalent',async()=>{
  const {resolveActiveWorkerBaseline}=await import('../scripts/select-worker-baseline.mjs');
  await assert.rejects(()=>resolveActiveWorkerBaseline({
    payload:{deployments:[deployment('deployment-old','2026-12-09T15:00:00.000Z',currentVersion)]},
    workerName:'source-ao-web-staging',accountId:'account-id',token:'secret-token',
    fetchImpl:async(url)=>{
      const value=String(url);
      if(value.endsWith('/versions/'+currentVersion)){
        return new Response(JSON.stringify({success:true,result:{id:currentVersion,annotations:{}}}),{
          status:200,headers:{'content-type':'application/json'}
        });
      }
      return new Response(JSON.stringify({success:true,result:[{id:replacementVersion,number:151,annotations:{'workers/message':'unrelated release'}}]}),{
        status:200,headers:{'content-type':'application/json'}
      });
    }
  }),/no readable full commit SHA annotation/);
});
