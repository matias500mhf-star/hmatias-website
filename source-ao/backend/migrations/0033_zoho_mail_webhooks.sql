-- Zoho Mail incoming webhook: encrypted handshake secret and minimal, encrypted event metadata.
-- No message body, HTML, attachments, or raw webhook payload is retained.
CREATE TABLE IF NOT EXISTS zoho_mail_webhook_config (
  integration_key TEXT PRIMARY KEY CHECK(integration_key='mail'),
  encrypted_secret TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS zoho_mail_webhook_events (
  event_hash TEXT PRIMARY KEY,
  message_id TEXT,
  encrypted_metadata TEXT NOT NULL,
  received_at TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_zoho_mail_webhook_events_created ON zoho_mail_webhook_events(created_at DESC);
