-- Official public notices published by Angola's Serviço Nacional da Contratação Pública.
-- This is a read-only public listing endpoint; it does not submit bids or authenticate a supplier.
INSERT OR IGNORE INTO opportunity_sources(
  id,name,source_url,source_kind,active,priority,scan_interval_minutes,country_code,currency_code,adapter
) VALUES(
  'sncp-angola-public-notices',
  'SNCP — Portal de Compras Públicas de Angola',
  'https://compraspublicas.minfin.gov.ao/ComprasPublicas/servicos/anunciopublico/listar',
  'json_feed',1,1,15,'AO','AOA','sncp_angola'
);
