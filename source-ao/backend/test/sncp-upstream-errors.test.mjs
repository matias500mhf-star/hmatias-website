import test from 'node:test';
import assert from 'node:assert/strict';
import {isSncpUpstreamFailure} from '../scripts/sncp-upstream-errors.mjs';

test('classifies only known transient SNCP upstream failures as skippable',()=>{
  const accepted=[
    'sncp_http_408',
    'sncp_http_425',
    'sncp_http_429',
    'sncp_http_500',
    'sncp_http_502',
    'sncp_http_503',
    'sncp_http_504',
    'sncp_timeout',
    'sncp_network_error',
    'sncp_json_invalid(content_type=text/plain;encoding=identity;bytes=0;prefix=empty;attempts=3)'
  ];
  for(const error of accepted) assert.equal(isSncpUpstreamFailure(error),true,error);
});

test('does not hide adapter, source-allowlist, redirect or malformed-body regressions',()=>{
  const rejected=[
    'sncp_source_url_not_approved',
    'sncp_redirect_rejected',
    'sncp_response_shape_invalid',
    'sncp_http_403',
    'sncp_http_404',
    'sncp_json_invalid(content_type=text/plain;encoding=identity;bytes=18;prefix=html;attempts=3)',
    'sncp_json_invalid(content_type=text/plain;encoding=identity;bytes=0;prefix=other;attempts=3)',
    'sncp_json_invalid(content_type=text/plain;encoding=identity;bytes=0;prefix=empty;attempts=3) extra'
  ];
  for(const error of rejected) assert.equal(isSncpUpstreamFailure(error),false,error);
});
