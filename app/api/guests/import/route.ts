import { NextResponse } from 'next/server'
import { requireClient } from '@/lib/auth/client'
import { db } from '@/lib/db'

export async function POST(req: Request) {
  const auth = await requireClient('guests')
  if (auth.response) return auth.response
  const body = await req.json().catch(() => null)
  if (typeof body?.event_id !== 'string' || !Array.isArray(body?.guests) || !body.guests.length || body.guests.length > 500) {
    return NextResponse.json({ error: 'La lista de invitados no es válida.' }, { status: 400 })
  }

  const events = await db<Array<{ id: string }>>`
    SELECT id FROM events WHERE id = ${body.event_id} AND client_id = ${auth.session.userId}
  `
  if (!events[0]) return NextResponse.json({ error: 'Evento no encontrado.' }, { status: 404 })

  const cleanGuests = body.guests
    .map((guest: unknown) => {
      const row = guest && typeof guest === 'object' ? guest as Record<string, unknown> : {}
      return {
        name: typeof row.name === 'string' ? row.name.trim().slice(0, 120) : '',
        phone: typeof row.phone === 'string' ? row.phone.trim().slice(0, 40) : null,
      }
    })
    .filter((guest: { name: string }) => guest.name)

  const guests = await db.begin(async sql => {
    const inserted = []
    for (const guest of cleanGuests) {
      const [row] = await sql`
        INSERT INTO guests (event_id, name, phone)
        VALUES (${body.event_id}, ${guest.name}, ${guest.phone || null}) RETURNING *
      `
      inserted.push(row)
    }
    return inserted
  })
  return NextResponse.json({ guests }, { status: 201 })
}
