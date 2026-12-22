-- Upgrade the SNCP source seeded by migration 0009/0010.
-- Replace the old HTML-homepage scan with the verified public JSON listing endpoint.
-- Do not create a second competing SNCP registry row.
ALTER TABLE opportunity_sources ADD COLUMN scan_cursor_json TEXT;

UPDATE opportunity_sources
SET
  name='SNCP — Portal de Compras Públicas de Angola',
  source_url='https://compraspublicas.minfin.gov.ao/ComprasPublicas/servicos/anunciopublico/listar',
  source_kind='json_feed',
  active=1,
  priority=1,
  scan_interval_minutes=15,
  country_code='AO',
  currency_code='AOA',
  adapter='sncp_angola',
  last_checked_at=NULL,
  last_success_at=NULL,
  last_error=NULL,
  scan_cursor_json=NULL,
  updated_at=CURRENT_TIMESTAMP
WHERE id='sncp-public-procurement';
