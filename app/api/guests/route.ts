import { NextResponse } from 'next/server'
import { requireClient } from '@/lib/auth/client'
import { db } from '@/lib/db'
import { cleanInvitedCount, invitedCountSupported } from '@/lib/guests'

export async function GET() {
  const auth = await requireClient('guests')
  if (auth.response) return auth.response
  const guests = await db`
    SELECT g.* FROM guests g
    JOIN events e ON e.id = g.event_id
    WHERE e.client_id = ${auth.session.userId}
    ORDER BY g.created_at
  `
  return NextResponse.json({ guests })
}

export async function POST(req: Request) {
  const auth = await requireClient('guests')
  if (auth.response) return auth.response
  const body = await req.json().catch(() => null)
  const name = typeof body?.name === 'string' ? body.name.trim().slice(0, 120) : ''
  const phone = typeof body?.phone === 'string' ? body.phone.trim().slice(0, 40) : null
  if (!name || typeof body?.event_id !== 'string') {
    return NextResponse.json({ error: 'Datos inválidos.' }, { status: 400 })
  }
  const invited = cleanInvitedCount(body?.invited_count)
  const withCount = invited !== null && await invitedCountSupported()
  const rows = withCount
    ? await db`
        INSERT INTO guests (event_id, name, phone, invited_count)
        SELECT e.id, ${name}, ${phone || null}, ${invited}
        FROM events e WHERE e.id = ${body.event_id} AND e.client_id = ${auth.session.userId}
        RETURNING *
      `
    : await db`
        INSERT INTO guests (event_id, name, phone)
        SELECT e.id, ${name}, ${phone || null}
        FROM events e WHERE e.id = ${body.event_id} AND e.client_id = ${auth.session.userId}
        RETURNING *
      `
  if (!rows[0]) return NextResponse.json({ error: 'Evento no encontrado.' }, { status: 404 })
  return NextResponse.json({ guest: rows[0] }, { status: 201 })
}
