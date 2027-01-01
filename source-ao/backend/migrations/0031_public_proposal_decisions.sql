ALTER TABLE sourcing_commercial_cases ADD COLUMN proposal_sent_at TEXT;
ALTER TABLE sourcing_commercial_cases ADD COLUMN proposal_decision_at TEXT;

CREATE INDEX IF NOT EXISTS idx_sourcing_commercial_cases_public_proposal
  ON sourcing_commercial_cases(proposal_status, proposal_sent_at);
