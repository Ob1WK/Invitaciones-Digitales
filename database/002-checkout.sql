BEGIN;
CREATE TABLE IF NOT EXISTS plans (
  id TEXT PRIMARY KEY CHECK (id IN ('whatsapp','panel','full')),
  price NUMERIC(12,2) CHECK (price > 0)
);
INSERT INTO plans (id) VALUES ('whatsapp'), ('panel'), ('full') ON CONFLICT DO NOTHING;
CREATE TABLE IF NOT EXISTS business_settings (
  id BOOLEAN PRIMARY KEY DEFAULT true CHECK (id),
  holder TEXT NOT NULL DEFAULT '', bank TEXT NOT NULL DEFAULT '',
  alias TEXT NOT NULL DEFAULT '', cbu TEXT NOT NULL DEFAULT ''
);
INSERT INTO business_settings(id) VALUES (true) ON CONFLICT DO NOTHING;
ALTER TABLE accounts ADD COLUMN IF NOT EXISTS plan_id TEXT REFERENCES plans(id);
ALTER TABLE accounts ADD COLUMN IF NOT EXISTS payment_status TEXT NOT NULL DEFAULT 'draft'
  CHECK (payment_status IN ('draft','pending','approved','suspended'));
ALTER TABLE accounts ADD COLUMN IF NOT EXISTS quoted_price NUMERIC(12,2);
ALTER TABLE accounts ADD COLUMN IF NOT EXISTS payment_reference TEXT;
ALTER TABLE accounts ADD COLUMN IF NOT EXISTS payment_reported_at TIMESTAMPTZ;
ALTER TABLE accounts ADD COLUMN IF NOT EXISTS approved_at TIMESTAMPTZ;
ALTER TABLE accounts ADD COLUMN IF NOT EXISTS approved_by UUID REFERENCES accounts(id);
ALTER TABLE events ADD COLUMN IF NOT EXISTS content JSONB NOT NULL DEFAULT '{}';
ALTER TABLE guests ADD COLUMN IF NOT EXISTS submission_key UUID;
CREATE UNIQUE INDEX IF NOT EXISTS guests_submission ON guests(event_id, submission_key);
ALTER TABLE gifts ADD COLUMN IF NOT EXISTS store_url TEXT;
CREATE TABLE IF NOT EXISTS auth_throttle (
  key TEXT PRIMARY KEY, attempts INTEGER NOT NULL DEFAULT 1, reset_at TIMESTAMPTZ NOT NULL
);
COMMIT;
