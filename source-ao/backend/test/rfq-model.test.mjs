import test from 'node:test';
import assert from 'node:assert/strict';
import { validateRfq, MAX_ITEMS } from '../../rfq-model.js';

const validPayload = (overrides = {}) => ({
  rfq_version: 1,
  client_token: 'a'.repeat(64),
  items: [{
    description: 'Cinta PP 9 mm para arquear',
    specification: 'Polipropileno, 9 mm',
    quantity: 5,
    unit: 'rolo',
    category: 'industrial-supply'
  }],
  requester_name: 'Comprador de Teste',
  company: 'Empresa de Teste, Lda',
  tax_id: '5412345678',
  buyer_type: 'company',
  sector: 'industrial_mro',
  incoterm: 'DDP',
  required_certifications: [],
  requester_contact: '+244 923 000 000',
  contact_channel: 'whatsapp',
  location: 'Viana, Luanda',
  needed_by: '2026-12-28',
  urgency: 'urgent',
  intent: 'ready',
  alternatives: 'discuss',
  budget: 250000,
  notes: 'Pedido de integração automatizado.',
  consent: true,
  origin: 'source-ao',
  language: 'pt',
  website: '',
  ...overrides
});

const catalog = { items: [] };
const now = new Date('2026-12-20T00:00:00.000Z');

test('PR #327 RFQ contract accepts a complete multi-item procurement request', () => {
  const payload = validPayload({
    items: [
      { description: 'Cinta PP 9 mm para arquear', specification: 'Polipropileno', quantity: 5, unit: 'rolo', category: 'industrial-supply' },
      { description: 'Luvas de protecção industrial', specification: 'Tamanho XL', quantity: 20, unit: 'par', category: 'industrial-supply' }
    ]
  });
  const result = validateRfq(payload, catalog, now);
  assert.equal(result.ok, true);
  assert.equal(result.value.items.length, 2);
  assert.equal(result.value.currency, 'AOA');
  assert.equal(result.value.location, 'Viana, Luanda');
  assert.equal(result.value.consent, true);
});

test('PR #327 RFQ contract rejects the short tok_ client token used by the PR #2 simulator', () => {
  const result = validateRfq(validPayload({ client_token: 'tok_123456789abc' }), catalog, now);
  assert.equal(result.ok, false);
  assert.equal(result.code, 'invalid_token');
});

test('PR #327 RFQ contract requires a tax identifier for company buyers', () => {
  const result = validateRfq(validPayload({ tax_id: '' }), catalog, now);
  assert.equal(result.ok, false);
  assert.equal(result.code, 'invalid_text');
});

test('PR #327 RFQ contract rejects requests without explicit privacy consent', () => {
  const result = validateRfq(validPayload({ consent: false }), catalog, now);
  assert.equal(result.ok, false);
  assert.equal(result.code, 'invalid_consent');
});

test('PR #327 RFQ contract enforces the maximum allowed line items', () => {
  const items = Array.from({ length: MAX_ITEMS + 1 }, (_, index) => ({
    description: `Material de teste ${index + 1}`,
    specification: '',
    quantity: 1,
    unit: 'un',
    category: 'industrial-supply'
  }));
  const result = validateRfq(validPayload({ items }), catalog, now);
  assert.equal(result.ok, false);
  assert.equal(result.code, 'invalid_items');
});
