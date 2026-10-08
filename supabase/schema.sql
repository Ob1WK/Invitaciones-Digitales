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
  party_size   INTEGER NOT NULL DEFAULT 1 CHECK (party_size BETWEEN 1 AND 20),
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
DROP POLICY IF EXISTS "clients_own" ON clients;
CREATE POLICY "clients_own" ON clients
  FOR ALL USING (id = auth.uid());

-- Eventos: ven solo sus propios eventos
DROP POLICY IF EXISTS "events_own" ON events;
CREATE POLICY "events_own" ON events
  FOR ALL USING (client_id = auth.uid());

-- Invitados: solo del evento del cliente logueado
DROP POLICY IF EXISTS "guests_own" ON guests;
CREATE POLICY "guests_own" ON guests
  FOR ALL USING (
    event_id IN (SELECT id FROM events WHERE client_id = auth.uid())
  );

-- Regalos: ídem
DROP POLICY IF EXISTS "gifts_own" ON gifts;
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

ALTER TABLE guests
  ADD COLUMN IF NOT EXISTS party_size INTEGER NOT NULL DEFAULT 1
  CHECK (party_size BETWEEN 1 AND 20);

-- ============================================================
-- Operaciones públicas atómicas (invitation endpoints)
-- ============================================================

CREATE OR REPLACE FUNCTION submit_public_rsvp(
  p_slug TEXT,
  p_name TEXT,
  p_status TEXT,
  p_party_size INTEGER DEFAULT 1,
  p_notes TEXT DEFAULT NULL
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_event_id UUID;
  v_max_capacity INTEGER;
  v_confirmed INTEGER;
  v_guest_id UUID;
BEGIN
  IF p_status NOT IN ('pending', 'confirmed', 'declined') THEN
    RAISE EXCEPTION 'INVALID_RSVP_STATUS';
  END IF;

  SELECT e.id, e.max_capacity
    INTO v_event_id, v_max_capacity
  FROM events e
  JOIN clients c ON c.id = e.client_id
  WHERE e.slug = p_slug
    AND e.is_active = true
    AND c.is_active = true
    AND e.event_type IN ('invitation', 'both')
  FOR UPDATE OF e;

  IF v_event_id IS NULL THEN
    RAISE EXCEPTION 'EVENT_NOT_AVAILABLE';
  END IF;

  IF p_status = 'confirmed' AND v_max_capacity IS NOT NULL THEN
    SELECT COALESCE(SUM(party_size), 0)
      INTO v_confirmed
    FROM guests
    WHERE event_id = v_event_id AND rsvp_status = 'confirmed';

    IF v_confirmed + p_party_size > v_max_capacity THEN
      RAISE EXCEPTION 'CAPACITY_EXCEEDED';
    END IF;
  END IF;

  INSERT INTO guests (event_id, name, rsvp_status, party_size, responded_at, notes)
  VALUES (
    v_event_id,
    p_name,
    p_status,
    CASE WHEN p_status = 'confirmed' THEN p_party_size ELSE 1 END,
    now(),
    NULLIF(p_notes, '')
  )
  RETURNING id INTO v_guest_id;

  RETURN v_guest_id;
END;
$$;

CREATE OR REPLACE FUNCTION reserve_public_gift(
  p_slug TEXT,
  p_gift_id UUID,
  p_reserved_by TEXT
)
RETURNS UUID
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  UPDATE gifts AS g
  SET status = 'reserved', reserved_by = p_reserved_by
  FROM events AS e
  JOIN clients AS c ON c.id = e.client_id
  WHERE g.id = p_gift_id
    AND g.event_id = e.id
    AND e.slug = p_slug
    AND e.is_active = true
    AND c.is_active = true
    AND e.event_type IN ('gift_list', 'both')
    AND g.status = 'available'
  RETURNING g.id;
$$;

REVOKE ALL ON FUNCTION submit_public_rsvp(TEXT, TEXT, TEXT, INTEGER, TEXT) FROM PUBLIC;
REVOKE ALL ON FUNCTION reserve_public_gift(TEXT, UUID, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION submit_public_rsvp(TEXT, TEXT, TEXT, INTEGER, TEXT) TO service_role;
GRANT EXECUTE ON FUNCTION reserve_public_gift(TEXT, UUID, TEXT) TO service_role;
