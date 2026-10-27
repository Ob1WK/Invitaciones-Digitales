-- Sandbox del administrador, origen del pago (transferencia, regalo, cupón) y cupones de descuento.
-- Aplicar con el rol de la aplicación, después de 006-origen-y-contacto.sql y ANTES de publicar la versión que lo usa.
BEGIN;

-- Cupones de descuento que carga el administrador y los clientes aplican antes de pagar.
CREATE TABLE IF NOT EXISTS coupons (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT NOT NULL CHECK (code ~ '^[A-Z0-9_-]{3,32}$'),
  kind TEXT NOT NULL CHECK (kind IN ('percent', 'fixed')),
  value NUMERIC(12,2) NOT NULL CHECK (value > 0),
  max_uses INTEGER CHECK (max_uses IS NULL OR max_uses > 0),
  used_count INTEGER NOT NULL DEFAULT 0 CHECK (used_count >= 0),
  expires_at TIMESTAMPTZ,
  is_active BOOLEAN NOT NULL DEFAULT true,
  note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (kind <> 'percent' OR value < 100)
);
CREATE UNIQUE INDEX IF NOT EXISTS coupons_code_unique ON coupons (code);

-- Cómo se abonó la invitación: transferencia (o efectivo, verificado por el administrador) o regalo del administrador.
ALTER TABLE accounts ADD COLUMN IF NOT EXISTS payment_origin TEXT CHECK (payment_origin IN ('transfer', 'gift'));
-- Precio de lista del plan al hacer el pedido y descuento aplicado con un cupón (quoted_price = list_price - discount_amount).
ALTER TABLE accounts ADD COLUMN IF NOT EXISTS list_price NUMERIC(12,2);
ALTER TABLE accounts ADD COLUMN IF NOT EXISTS coupon_id UUID REFERENCES coupons(id) ON DELETE SET NULL;
ALTER TABLE accounts ADD COLUMN IF NOT EXISTS coupon_code TEXT;
ALTER TABLE accounts ADD COLUMN IF NOT EXISTS discount_amount NUMERIC(12,2) CHECK (discount_amount IS NULL OR discount_amount >= 0);

-- Las invitaciones ya habilitadas se pagaron por transferencia.
UPDATE accounts SET payment_origin = 'transfer' WHERE role = 'client' AND payment_status = 'approved' AND payment_origin IS NULL;

-- Sandbox: cada administrador tiene una cuenta de cliente de prueba (no figura en las listas ni en las estadísticas).
ALTER TABLE accounts ADD COLUMN IF NOT EXISTS is_sandbox BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE accounts ADD COLUMN IF NOT EXISTS sandbox_owner UUID REFERENCES accounts(id) ON DELETE CASCADE;
CREATE UNIQUE INDEX IF NOT EXISTS accounts_sandbox_owner ON accounts (sandbox_owner) WHERE sandbox_owner IS NOT NULL;

COMMIT;
