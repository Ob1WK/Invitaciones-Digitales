-- Invitaciones personalizadas: cuántas personas incluye la invitación de cada invitado.
-- NULL = invitación abierta (sin límite). Aplicar con el rol de la aplicación, después de 002-checkout.sql.
BEGIN;
ALTER TABLE guests ADD COLUMN IF NOT EXISTS invited_count INTEGER CHECK (invited_count BETWEEN 1 AND 20);
COMMIT;
