-- Mejora de plan después del pago y registro de la aceptación de los términos.
-- Aplicar con el rol de la aplicación, después de 004-crecimiento.sql y ANTES de publicar la versión que lo usa.
BEGIN;

-- Aceptación de términos y política de privacidad al crear la cuenta.
ALTER TABLE accounts ADD COLUMN IF NOT EXISTS terms_accepted_at TIMESTAMPTZ;

-- Mejora de plan: la cuenta conserva su plan actual hasta que el administrador aprueba la diferencia.
ALTER TABLE accounts ADD COLUMN IF NOT EXISTS upgrade_plan_id TEXT REFERENCES plans(id);
ALTER TABLE accounts ADD COLUMN IF NOT EXISTS upgrade_price NUMERIC(12,2) CHECK (upgrade_price IS NULL OR upgrade_price > 0);
ALTER TABLE accounts ADD COLUMN IF NOT EXISTS upgrade_requested_at TIMESTAMPTZ;
ALTER TABLE accounts ADD COLUMN IF NOT EXISTS upgrade_reference TEXT;
ALTER TABLE accounts ADD COLUMN IF NOT EXISTS upgrade_reported_at TIMESTAMPTZ;

COMMIT;
