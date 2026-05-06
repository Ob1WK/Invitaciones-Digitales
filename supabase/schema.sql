-- ============================================================
-- SCHEMA — Invitaciones Digitales Platform
-- Ejecutar en Supabase → SQL Editor
-- ============================================================

-- Tabla: clients (perfil extra, referencia a auth.users)
CREATE TABLE IF NOT EXISTS clients (
  id          UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email       TEXT NOT NULL,
  full_name   TEXT,
  is_active   BOOLEAN DEFAULT true,
  created_at  TIMESTAMPTZ DEFAULT now()
);

-- Tabla: events
CREATE TABLE IF NOT EXISTS events (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id     UUID REFERENCES clients(id) ON DELETE CASCADE,
  slug          TEXT UNIQUE NOT NULL,
  event_name    TEXT NOT NULL,
  event_date    DATE,
  venue         TEXT,
  event_type    TEXT NOT NULL DEFAULT 'both'
                CHECK (event_type IN ('invitation','gift_list','both')),
  max_capacity  INTEGER,
  custom_url        TEXT,
  template_id       TEXT,
  primary_color     TEXT,
  secondary_color   TEXT,
  template_status   TEXT DEFAULT NULL
                    CHECK (template_status IN ('pending', 'ready')),
  is_active     BOOLEAN DEFAULT true,
  created_at    TIMESTAMPTZ DEFAULT now()
);

-- Tabla: guests
CREATE TABLE IF NOT EXISTS guests (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id     UUID REFERENCES events(id) ON DELETE CASCADE,
  name         TEXT NOT NULL,
  phone        TEXT,
  rsvp_status  TEXT DEFAULT 'pending'
               CHECK (rsvp_status IN ('pending','confirmed','declined')),
  responded_at TIMESTAMPTZ,
  notes        TEXT,
  created_at   TIMESTAMPTZ DEFAULT now()
);

-- Tabla: gifts
CREATE TABLE IF NOT EXISTS gifts (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id     UUID REFERENCES events(id) ON DELETE CASCADE,
  name         TEXT NOT NULL,
  description  TEXT,
  image_url    TEXT,
  price_range  TEXT,
  status       TEXT DEFAULT 'available'
               CHECK (status IN ('available','reserved','delivered')),
  reserved_by  TEXT,
  delivered_at TIMESTAMPTZ,
  created_at   TIMESTAMPTZ DEFAULT now()
);

-- ============================================================
-- RLS — Row Level Security
-- ============================================================

ALTER TABLE clients ENABLE ROW LEVEL SECURITY;
ALTER TABLE events  ENABLE ROW LEVEL SECURITY;
ALTER TABLE guests  ENABLE ROW LEVEL SECURITY;
ALTER TABLE gifts   ENABLE ROW LEVEL SECURITY;

-- Clientes: ven solo su propio perfil
CREATE POLICY "clients_own" ON clients
  FOR ALL USING (id = auth.uid());

-- Eventos: ven solo sus propios eventos
CREATE POLICY "events_own" ON events
  FOR ALL USING (client_id = auth.uid());

-- Invitados: solo del evento del cliente logueado
CREATE POLICY "guests_own" ON guests
  FOR ALL USING (
    event_id IN (SELECT id FROM events WHERE client_id = auth.uid())
  );

-- Regalos: ídem
CREATE POLICY "gifts_own" ON gifts
  FOR ALL USING (
    event_id IN (SELECT id FROM events WHERE client_id = auth.uid())
  );

-- ============================================================
-- INDEXES (performance)
-- ============================================================
CREATE INDEX IF NOT EXISTS idx_events_client   ON events(client_id);
CREATE INDEX IF NOT EXISTS idx_guests_event    ON guests(event_id);
CREATE INDEX IF NOT EXISTS idx_guests_status   ON guests(rsvp_status);
CREATE INDEX IF NOT EXISTS idx_gifts_event     ON gifts(event_id);
CREATE INDEX IF NOT EXISTS idx_gifts_status    ON gifts(status);
