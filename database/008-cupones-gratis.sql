-- Cupones que dejan la invitación gratis: un porcentaje de hasta 100 y un nuevo origen de pago, "coupon".
-- Aplicar con el rol de la aplicación, después de 007-sandbox-y-cupones.sql y ANTES de publicar la versión que lo usa.
BEGIN;

-- El porcentaje podía ser como máximo 99,99: ahora puede llegar a 100 (gratis). Se reemplaza la restricción sin depender de su nombre.
DO $$
DECLARE c RECORD;
BEGIN
  FOR c IN SELECT conname FROM pg_constraint
    WHERE conrelid = 'coupons'::regclass AND contype = 'c' AND pg_get_constraintdef(oid) LIKE '%percent%' AND pg_get_constraintdef(oid) LIKE '%100%'
  LOOP
    EXECUTE format('ALTER TABLE coupons DROP CONSTRAINT %I', c.conname);
  END LOOP;
END $$;
ALTER TABLE coupons ADD CONSTRAINT coupons_percent_max CHECK (kind <> 'percent' OR value <= 100);

-- Una invitación habilitada porque un cupón cubrió todo el importe no es ni una transferencia ni un regalo del administrador.
DO $$
DECLARE c RECORD;
BEGIN
  FOR c IN SELECT conname FROM pg_constraint
    WHERE conrelid = 'accounts'::regclass AND contype = 'c' AND pg_get_constraintdef(oid) LIKE '%payment_origin%'
  LOOP
    EXECUTE format('ALTER TABLE accounts DROP CONSTRAINT %I', c.conname);
  END LOOP;
END $$;
ALTER TABLE accounts ADD CONSTRAINT accounts_payment_origin_check CHECK (payment_origin IN ('transfer', 'gift', 'coupon'));

COMMIT;
