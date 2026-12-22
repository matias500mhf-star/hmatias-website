import assert from 'node:assert/strict';
import {
  buildSncpAngolaRequestBody,
  normalizeSncpAngolaNotice,
  parseSncpAngolaDate
} from '../src/opportunity-pipeline.js';

const endpoint = 'https://compraspublicas.minfin.gov.ao/ComprasPublicas/servicos/anunciopublico/listar';
const controller = new AbortController();
const timeout = setTimeout(() => controller.abort(), 12000);

let response;
try {
  response = await fetch(endpoint, {
    method: 'POST',
    redirect: 'error',
    signal: controller.signal,
    headers: {
      accept: 'application/json',
      'content-type': 'application/json;charset=UTF-8'
    },
    body: JSON.stringify(buildSncpAngolaRequestBody({ page: 1, pageSize: 50 }))
  });
} finally {
  clearTimeout(timeout);
}

assert.equal(response.status, 200, 'SNCP public listing must return HTTP 200');
assert.match(response.headers.get('content-type') || '', /application\/json/i, 'SNCP public listing must return JSON');

const body = await response.text();
assert.ok(body.length > 0 && body.length <= 1_200_000, 'SNCP response must be non-empty and within the configured size limit');

let payload;
try {
  payload = JSON.parse(body);
} catch {
  throw new Error('SNCP public listing returned invalid JSON');
}

assert.equal(Number(payload?.codigoRetorno), 200, 'SNCP must report codigoRetorno=200');
const data = payload?.objetoRetorno?.data;
assert.ok(Array.isArray(data?.lista), 'SNCP response must contain objetoRetorno.data.lista');
assert.ok(Number(data.totalRegistros) > 0, 'SNCP public listing must expose records');

const source = {
  id: 'sncp-public-procurement',
  name: 'SNCP — Portal de Compras Públicas de Angola',
  country_code: 'AO',
  currency_code: 'AOA'
};
const now = Date.now();
const candidates = data.lista
  .map(row => normalizeSncpAngolaNotice(row, source, now))
  .filter(Boolean);

assert.ok(candidates.length > 0, 'SNCP page must contain at least one current, published notice with a valid deadline');
const publicationDates = data.lista
  .map(row => parseSncpAngolaDate(row.publicacao || row.inicio))
  .filter(Boolean)
  .map(value => Date.parse(value));
assert.ok(publicationDates.length >= 2, 'SNCP page must expose publication dates for a recency-order check');
for (let index=1; index<publicationDates.length; index++) {
  assert.ok(publicationDates[index-1] >= publicationDates[index], 'SNCP records are not ordered by publication date newest-first');
}
for (const candidate of candidates) {
  assert.equal(candidate.country_code, 'AO');
  assert.equal(candidate.currency_code, 'AOA');
  assert.ok(candidate.reference, 'SNCP candidate must have a public reference');
  assert.ok(candidate.deadline && Date.parse(candidate.deadline) > now, 'SNCP candidate deadline must be in the future');
  assert.match(candidate.source_url, /^https:\/\/compraspublicas\.minfin\.gov\.ao\/ComprasPublicas\/(?:AnuncioPdfServlet|EspelhoProcedimentoEletronicoServlet)\?/);
  assert.doesNotMatch(candidate.scope_summary || '', /@|\+244\s*\d{3}/, 'Candidate summary must not expose public notice contact details');
  assert.doesNotMatch(candidate.evidence_excerpt || '', /@|\+244\s*\d{3}/, 'Evidence excerpt must not expose public notice contact details');
}

console.log(JSON.stringify({
  status: 'PASS',
  source: 'SNCP — Portal de Compras Públicas de Angola',
  total_records: Number(data.totalRegistros),
  page_records: data.lista.length,
  current_published_candidates: candidates.length,
  publication_order: 'newest_first_verified',
  sample_references: candidates.slice(0, 5).map(item => item.reference),
  checked_at: new Date().toISOString()
}, null, 2));
