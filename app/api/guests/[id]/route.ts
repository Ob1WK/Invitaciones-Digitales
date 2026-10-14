import { NextResponse } from 'next/server'
import { requireClient } from '@/lib/auth/client'
import { db } from '@/lib/db'
import { cleanInvitedCount, invitedCountSupported } from '@/lib/guests'

const STATUSES = new Set(['pending', 'confirmed', 'declined'])

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireClient('guests')
  if (auth.response) return auth.response
  const { id } = await params
  const body = await req.json().catch(() => null)

  // El anfitrión envió o recordó la invitación por WhatsApp: queda registrado para hacer el seguimiento.
  if (body && (body.mark === 'sent' || body.mark === 'reminded')) {
    const rows = body.mark === 'sent'
      ? await db`UPDATE guests g SET sent_at = now() FROM events e WHERE g.id = ${id} AND e.id = g.event_id AND e.client_id = ${auth.session.userId} RETURNING g.id`
      : await db`UPDATE guests g SET sent_at = COALESCE(sent_at, now()), reminded_at = now() FROM events e WHERE g.id = ${id} AND e.id = g.event_id AND e.client_id = ${auth.session.userId} RETURNING g.id`
    if (!rows[0]) return NextResponse.json({ error: 'Invitado no encontrado.' }, { status: 404 })
    return NextResponse.json({ ok: true })
  }

  // Cantidad de personas que incluye la invitación (null = invitación abierta).
  if (body && typeof body === 'object' && 'invited_count' in body) {
    const invited = cleanInvitedCount(body.invited_count)
    if (body.invited_count !== null && body.invited_count !== '' && invited === null) return NextResponse.json({ error: 'La cantidad debe estar entre 1 y 20.' }, { status: 400 })
    if (!await invitedCountSupported()) return NextResponse.json({ error: 'Falta aplicar la actualización de base de datos 003-guest-invitations.sql.' }, { status: 409 })
    const rows = await db`
      UPDATE guests g SET invited_count = ${invited} FROM events e
      WHERE g.id = ${id} AND e.id = g.event_id AND e.client_id = ${auth.session.userId}
      RETURNING g.id
    `
    if (!rows[0]) return NextResponse.json({ error: 'Invitado no encontrado.' }, { status: 404 })
    return NextResponse.json({ ok: true })
  }

  const status = typeof body?.rsvp_status === 'string' ? body.rsvp_status : ''
  if (!STATUSES.has(status)) return NextResponse.json({ error: 'Estado inválido.' }, { status: 400 })

  try {
    await db.begin(async sql => {
      const [event] = await sql`SELECT e.id, e.max_capacity FROM events e JOIN guests g ON g.event_id = e.id
        WHERE g.id = ${id} AND e.client_id = ${auth.session.userId} FOR UPDATE OF e`
      if (!event) throw new Error('Invitado no encontrado.')
      const [guest] = await sql`SELECT party_size FROM guests WHERE id = ${id}`
      if (status === 'confirmed' && event.max_capacity) {
        const [count] = await sql`SELECT COALESCE(sum(party_size),0)::integer total FROM guests WHERE event_id = ${event.id} AND id <> ${id} AND rsvp_status = 'confirmed'`
        if (count.total + guest.party_size > event.max_capacity) throw new Error('Se supera la capacidad del evento.')
      }
      await sql`UPDATE guests SET rsvp_status = ${status}, responded_at = now() WHERE id = ${id}`
    })
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'No se pudo actualizar.' }, { status: 409 })
  }
  return NextResponse.json({ ok: true })
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireClient('guests')
  if (auth.response) return auth.response
  const { id } = await params
  await db`
    DELETE FROM guests g USING events e
    WHERE g.id = ${id} AND e.id = g.event_id AND e.client_id = ${auth.session.userId}
  `
  return NextResponse.json({ ok: true })
}
