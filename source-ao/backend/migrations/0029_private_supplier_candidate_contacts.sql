ALTER TABLE search_candidates ADD COLUMN private_contact_encrypted TEXT;

CREATE INDEX IF NOT EXISTS idx_private_supplier_contacts_updated
  ON private_sourcing_suppliers(updated_at DESC);
