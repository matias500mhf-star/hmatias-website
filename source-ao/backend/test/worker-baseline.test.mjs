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
