import { cache } from 'react'
import { db } from './db'
import { getSession } from './auth/session'
import { redirect } from 'next/navigation'
import type { TransactionSql } from 'postgres'

export type EventRecord = {
  id: string
  client_id: string
  slug: string
  event_name: string
  event_date: string | null
  venue: string | null
  event_type: 'invitation' | 'gift_list' | 'both'
  max_capacity: number | null
  custom_url: string | null
  template_id: string | null
  primary_color: string | null
  secondary_color: string | null
  template_status: 'pending' | 'ready' | null
  is_active: boolean
  created_at: string
  content: Record<string, string>
}

export type ClientRecord = {
  plan_id: string | null
  payment_status: string
  quoted_price: string | null
  list_price: string | null
  discount_amount: string | null
  coupon_code: string | null
  payment_origin: 'transfer' | 'gift' | 'coupon' | null
  is_sandbox: boolean
  payment_reference: string | null
  payment_reported_at: string | null
  upgrade_plan_id: string | null
  upgrade_price: string | null
  upgrade_requested_at: string | null
  upgrade_reference: string | null
  upgrade_reported_at: string | null
  signup_source: string | null
  signup_medium: string | null
  signup_campaign: string | null
  signup_referrer: string | null
  signup_landing: string | null
  signup_heard: string | null
  id: string
  email: string
  full_name: string | null
  is_active: boolean
  created_at: string
  events: EventRecord[]
}

export const getClient = cache(async function getClient(clientId: string) {
  const user = await getSession()
  if (!user || (user.role !== 'admin' && user.userId !== clientId)) redirect('/login')
  const rows = await db<ClientRecord[]>`
    SELECT a.id, a.email, a.full_name, a.is_active, a.created_at, a.plan_id, a.payment_status, a.quoted_price, a.list_price, a.discount_amount, a.coupon_code, a.payment_origin, a.is_sandbox, a.payment_reference, a.payment_reported_at,
      a.upgrade_plan_id, a.upgrade_price, a.upgrade_requested_at, a.upgrade_reference, a.upgrade_reported_at,
      a.signup_source, a.signup_medium, a.signup_campaign, a.signup_referrer, a.signup_landing, a.signup_heard,
      COALESCE(
        (SELECT json_agg(e ORDER BY e.created_at) FROM events e WHERE e.client_id = a.id),
        '[]'::json
      ) AS events
    FROM accounts a
    WHERE a.id = ${clientId} AND a.role = 'client'
    LIMIT 1
  `
  return rows[0] ?? null
})

export async function listClients() {
  const user = await getSession()
  if (user?.role !== 'admin') redirect('/login')
  return db<ClientRecord[]>`
    SELECT a.id, a.email, a.full_name, a.is_active, a.created_at, a.plan_id, a.payment_status, a.quoted_price, a.list_price, a.discount_amount, a.coupon_code, a.payment_origin, a.is_sandbox, a.payment_reference, a.payment_reported_at,
      a.upgrade_plan_id, a.upgrade_price, a.upgrade_requested_at, a.upgrade_reference, a.upgrade_reported_at,
      a.signup_source, a.signup_medium, a.signup_campaign, a.signup_referrer, a.signup_landing, a.signup_heard,
      COALESCE(
        (SELECT json_agg(e ORDER BY e.created_at) FROM events e WHERE e.client_id = a.id),
        '[]'::json
      ) AS events
    FROM accounts a
    WHERE a.role = 'client' AND NOT a.is_sandbox
    ORDER BY a.created_at DESC
  `
}

export const getEventForClient = cache(async function getEventForClient(clientId: string) {
  const user = await getSession()
  if (!user || (user.role !== 'admin' && user.userId !== clientId)) redirect('/login')
  const rows = await db<EventRecord[]>`
    SELECT e.*, e.event_date::text AS event_date
    FROM events e WHERE client_id = ${clientId} ORDER BY created_at LIMIT 1
  `
  return rows[0] ?? null
})

// Crea el borrador de la invitación si el cliente todavía no tiene una (dentro de una transacción).
export async function ensureEventIn(sql: TransactionSql, clientId: string) {
  await sql`SELECT pg_advisory_xact_lock(hashtext(${clientId}))`
  const [existing] = await sql`SELECT id FROM events WHERE client_id = ${clientId} LIMIT 1`
  if (existing) return
  await sql`INSERT INTO events(client_id, slug, event_name, event_type, template_id, content)
    VALUES (${clientId}, ${'evento-' + crypto.randomUUID().replace(/-/g, '').slice(0, 10)}, 'Nuestra celebración', 'invitation', 'boho', ${sql.json({ opening_style: 'envelope' })})`
}

// Todo cliente tiene su invitación desde el primer ingreso (borrador): se crea al abrir el editor.
export async function ensureEvent(clientId: string) {
  await db.begin(sql => ensureEventIn(sql, clientId))
}

// Lectura directa (sin la memoria de la petición): el editor la usa justo después de crear el borrador.
export async function loadEventForClient(clientId: string) {
  const rows = await db<EventRecord[]>`
    SELECT e.*, e.event_date::text AS event_date
    FROM events e WHERE client_id = ${clientId} ORDER BY created_at LIMIT 1
  `
  return rows[0] ?? null
}
