PRAGMA foreign_keys = ON;

-- Purchase orders are child records of the existing encrypted sourcing-request
-- workflow. This deliberately does not create a second RFQ table.
CREATE TABLE IF NOT EXISTS sourcing_purchase_orders (
  id TEXT PRIMARY KEY,
  request_id TEXT NOT NULL,
  po_code TEXT NOT NULL UNIQUE,
  access_token_hash TEXT NOT NULL,
  currency TEXT NOT NULL DEFAULT 'AOA'
    CHECK(currency IN ('AOA','USD','EUR','ZAR')),
  total_amount_minor INTEGER NOT NULL
    CHECK(total_amount_minor > 0),
  supplier_ref TEXT,
  tracking_status TEXT NOT NULL DEFAULT 'PO_EMITIDA'
    CHECK(tracking_status IN (
      'PO_EMITIDA','CONFIRMADA','EM_PREPARACAO','EM_TRANSITO',
      'DESEMBARACO','ENTREGUE','CANCELADA'
    )),
  estimated_delivery TEXT,
  logistics_notes TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY(request_id) REFERENCES sourcing_requests(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_sourcing_purchase_orders_request
  ON sourcing_purchase_orders(request_id, created_at DESC);

CREATE TABLE IF NOT EXISTS sourcing_purchase_order_compliance (
  purchase_order_id TEXT PRIMARY KEY,
  po_document_ref TEXT,
  delivery_note_document_ref TEXT,
  invoice_document_ref TEXT,
  certificates_document_ref TEXT,
  three_way_match_status TEXT NOT NULL DEFAULT 'PENDENTE'
    CHECK(three_way_match_status IN ('PENDENTE','DIVERGENCIA','APROVADO')),
  verified_by TEXT,
  verified_at TEXT,
  verification_notes TEXT,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY(purchase_order_id) REFERENCES sourcing_purchase_orders(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_sourcing_po_compliance_status
  ON sourcing_purchase_order_compliance(three_way_match_status, updated_at DESC);
