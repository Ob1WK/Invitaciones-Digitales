-- Origen de cada cuenta (de qué canal llegó) y WhatsApp de contacto del negocio.
-- Aplicar con el rol de la aplicación, después de 005-planes-y-terminos.sql y ANTES de publicar la versión que lo usa.
BEGIN;

-- Última campaña (utm_*) o sitio externo desde el que llegó la persona antes de registrarse, y su respuesta a "¿Cómo nos conociste?".
ALTER TABLE accounts ADD COLUMN IF NOT EXISTS signup_source TEXT;
ALTER TABLE accounts ADD COLUMN IF NOT EXISTS signup_medium TEXT;
ALTER TABLE accounts ADD COLUMN IF NOT EXISTS signup_campaign TEXT;
ALTER TABLE accounts ADD COLUMN IF NOT EXISTS signup_referrer TEXT;
ALTER TABLE accounts ADD COLUMN IF NOT EXISTS signup_landing TEXT;
ALTER TABLE accounts ADD COLUMN IF NOT EXISTS signup_heard TEXT;

-- Número de WhatsApp para consultas (solo dígitos, con código de país). Vacío: no se muestra el botón.
ALTER TABLE business_settings ADD COLUMN IF NOT EXISTS contact_whatsapp TEXT NOT NULL DEFAULT '';

COMMIT;
