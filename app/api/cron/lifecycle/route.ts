import { timingSafeEqual } from 'node:crypto'
import { db } from '@/lib/db'
import { emails } from '@/lib/email'
import { refreshInvitation } from '@/lib/invitation-cache'
import { addDays, formatDay, RETENTION_DAYS, todayAR, WARNING_DAYS } from '@/lib/lifecycle'

export const maxDuration = 60

function authorized(req: Request) {
  const secret = process.env.CRON_SECRET
  if (!secret) return false
  const given = req.headers.get('authorization') ?? ''
  const expected = `Bearer ${secret}`
  return given.length === expected.length && timingSafeEqual(Buffer.from(given), Buffer.from(expected))
}

type Row = { id: string; slug: string; event_name: string; event_date: string; client_id: string; email: string }

// Tarea diaria (Vercel Cron): avisa antes de eliminar, elimina las invitaciones vencidas y limpia datos de servicio.
export async function GET(req: Request) {
  if (!authorized(req)) return Response.json({ error: 'No autorizado' }, { status: 401 })
  const today = todayAR()
  const result = { warned: 0, deleted: 0, orphanFiles: 0 }

  // 1. Aviso: faltan WARNING_DAYS días o menos para que se elimine y todavía no se avisó.
  const toWarn = await db<Row[]>`
    SELECT e.id, e.slug, e.event_name, e.event_date::text AS event_date, e.client_id, a.email
    FROM events e JOIN accounts a ON a.id = e.client_id
    WHERE e.event_date IS NOT NULL AND e.expiry_notified_at IS NULL AND a.is_active = true
      AND e.event_date + ${RETENTION_DAYS - WARNING_DAYS}::int <= ${today}::date
      AND e.event_date + ${RETENTION_DAYS}::int >= ${today}::date`
  for (const row of toWarn) {
    const sent = await emails.expiryWarning(row.email, row.event_name, formatDay(addDays(row.event_date, RETENTION_DAYS)))
    // Sin proveedor de correo se reintenta mañana; el aviso también está visible en el panel.
    if (sent) { await db`UPDATE events SET expiry_notified_at = now() WHERE id = ${row.id}`; result.warned++ }
  }

  // 2. Eliminación: pasó un mes desde la fecha del evento. La cuenta queda lista para crear una invitación nueva.
  const expired = await db<Row[]>`
    SELECT e.id, e.slug, e.event_name, e.event_date::text AS event_date, e.client_id, a.email
    FROM events e JOIN accounts a ON a.id = e.client_id
    WHERE e.event_date IS NOT NULL AND e.event_date + ${RETENTION_DAYS}::int < ${today}::date`
  for (const row of expired) {
    await db.begin(async sql => {
      // Invitados, regalos y archivos se eliminan en cascada con el evento.
      await sql`DELETE FROM events WHERE id = ${row.id}`
      await sql`UPDATE accounts SET payment_status = 'draft', plan_id = NULL, quoted_price = NULL, payment_reference = NULL,
        payment_reported_at = NULL, approved_at = NULL, approved_by = NULL,
        list_price = NULL, payment_origin = NULL, coupon_id = NULL, coupon_code = NULL, discount_amount = NULL
        WHERE id = ${row.client_id} AND role = 'client'
          AND NOT EXISTS (SELECT 1 FROM events WHERE client_id = ${row.client_id})`
    })
    refreshInvitation(row.slug)
    await emails.expired(row.email, row.event_name).catch(() => false)
    result.deleted++
  }

  // 3. Archivos subidos que ya no usa ninguna invitación (reemplazados o quitados en el editor).
  const orphans = await db`
    DELETE FROM event_media m
    WHERE m.created_at < now() - interval '1 day'
      AND NOT EXISTS (SELECT 1 FROM events e WHERE e.id = m.event_id AND e.content::text LIKE '%' || m.id::text || '%')
      AND NOT EXISTS (SELECT 1 FROM gifts g WHERE g.event_id = m.event_id AND g.image_url LIKE '%' || m.id::text || '%')
    RETURNING m.id`
  result.orphanFiles = orphans.length

  // 4. Datos de servicio vencidos.
  await db`DELETE FROM auth_throttle WHERE reset_at < now() - interval '1 day'`
  await db`DELETE FROM auth_tokens WHERE expires_at < now() - interval '7 days' OR used_at < now() - interval '7 days'`

  console.log('[lifecycle]', JSON.stringify(result))
  return Response.json({ ok: true, node: process.version, ...result })
}
