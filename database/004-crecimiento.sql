-- Recuperación de contraseña, verificación de email, seguimiento de invitados y ciclo de vida de la invitación.
-- Aplicar con el rol de la aplicación, después de 003-guest-invitations.sql y ANTES de publicar la versión que lo usa.
BEGIN;

-- Verificación de email y cierre de sesiones anteriores al cambiar la contraseña.
ALTER TABLE accounts ADD COLUMN IF NOT EXISTS email_verified_at TIMESTAMPTZ;
ALTER TABLE accounts ADD COLUMN IF NOT EXISTS password_changed_at TIMESTAMPTZ;

-- Enlaces de un solo uso (restablecer contraseña / verificar email). Solo se guarda el hash.
CREATE TABLE IF NOT EXISTS auth_tokens (
  token_hash TEXT PRIMARY KEY,
  account_id UUID NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  purpose TEXT NOT NULL CHECK (purpose IN ('reset', 'verify')),
  expires_at TIMESTAMPTZ NOT NULL,
  used_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_auth_tokens_account ON auth_tokens(account_id, purpose);

-- Seguimiento por invitado: cuándo abrió su enlace y cuándo el anfitrión se lo envió o se lo recordó.
ALTER TABLE guests ADD COLUMN IF NOT EXISTS first_viewed_at TIMESTAMPTZ;
ALTER TABLE guests ADD COLUMN IF NOT EXISTS last_viewed_at TIMESTAMPTZ;
ALTER TABLE guests ADD COLUMN IF NOT EXISTS view_count INTEGER NOT NULL DEFAULT 0;
ALTER TABLE guests ADD COLUMN IF NOT EXISTS sent_at TIMESTAMPTZ;
ALTER TABLE guests ADD COLUMN IF NOT EXISTS reminded_at TIMESTAMPTZ;

-- Ciclo de vida: la invitación se elimina 30 días después del evento; se avisa una semana antes.
ALTER TABLE events ADD COLUMN IF NOT EXISTS expiry_notified_at TIMESTAMPTZ;

COMMIT;

-- Fotos y música que sube el cliente. Se guardan en la base y se eliminan con la invitación.
BEGIN;
CREATE TABLE IF NOT EXISTS event_media (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id UUID NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  kind TEXT NOT NULL CHECK (kind IN ('photo', 'audio', 'gift')),
  content_type TEXT NOT NULL,
  bytes INTEGER NOT NULL CHECK (bytes > 0),
  data BYTEA NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_event_media_event ON event_media(event_id);
COMMIT;
