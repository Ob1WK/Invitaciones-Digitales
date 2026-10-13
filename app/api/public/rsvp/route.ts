import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { GUEST_ID, invitedCountSupported } from '@/lib/guests'

const VALID_STATUSES = new Set(['pending', 'confirmed', 'declined'])

function cleanText(value: unknown, maxLength: number) {
  return typeof value === 'string' ? value.trim().slice(0, maxLength) : ''
}

export async function POST(req: Request) {
  if (!req.headers.get('content-type')?.includes('application/json')) {
    return NextResponse.json({ error: 'Se esperaba contenido JSON' }, { status: 415 })
  }
  const body = await req.json().catch(() => null)
  const slug = cleanText(body?.slug, 100).toLowerCase()
  const name = cleanText(body?.name, 120)
  const status = cleanText(body?.status, 20)
  const notes = cleanText(body?.notes, 500)
  const partySize = Number(body?.partySize)
  const submissionKey = cleanText(body?.submissionKey, 36)
  // Invitación personalizada: el enlace trae el id del invitado cargado por el anfitrión.
  const guestId = cleanText(body?.guestId, 36)
  if (guestId && !GUEST_ID.test(guestId)) return NextResponse.json({ error: 'Solicitud inválida.' }, { status: 400 })
  if (submissionKey && !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(submissionKey)) return NextResponse.json({ error: 'Solicitud inválida.' }, { status: 400 })

  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) || name.length < 2 || !VALID_STATUSES.has(status)) {
    return NextResponse.json({ error: 'Completá nombre y asistencia correctamente' }, { status: 400 })
  }
  if (!Number.isInteger(partySize) || partySize < 1 || partySize > 20) {
    return NextResponse.json({ error: 'La cantidad de personas no es válida' }, { status: 400 })
  }

  try {
    const id = await db.begin(async sql => {
      const events = await sql<Array<{ id: string; max_capacity: number | null }>>`
        SELECT e.id, e.max_capacity FROM events e
        JOIN accounts a ON a.id = e.client_id
        WHERE e.slug = ${slug} AND e.is_active = true AND a.is_active = true
          AND a.payment_status = 'approved' AND a.plan_id IN ('panel', 'full')
        FOR UPDATE OF e
      `
      const event = events[0]
      if (!event) throw new Error('EVENT_NOT_AVAILABLE')
      // Invitado cargado por el anfitrión: la respuesta actualiza su propia fila y respeta las personas incluidas.
      let existing: { id: string } | undefined
      if (guestId) {
        const withCount = await invitedCountSupported()
        const [invited] = withCount
          ? await sql<Array<{ id: string; invited_count: number | null }>>`SELECT id, invited_count FROM guests WHERE id = ${guestId} AND event_id = ${event.id}`
          : await sql<Array<{ id: string; invited_count: number | null }>>`SELECT id, NULL::integer AS invited_count FROM guests WHERE id = ${guestId} AND event_id = ${event.id}`
        if (invited) {
          if (status === 'confirmed' && invited.invited_count !== null && partySize > invited.invited_count) throw new Error('PARTY_TOO_LARGE')
          existing = { id: invited.id }
        }
      }
      // La misma clave identifica la respuesta de este navegador: un reintento o una corrección la actualiza sin duplicarla.
      if (!existing && submissionKey) {
        const [byKey] = await sql<Array<{ id: string }>>`SELECT id FROM guests WHERE event_id = ${event.id} AND submission_key = ${submissionKey}`
        existing = byKey
      }

      if (status === 'confirmed' && event.max_capacity !== null) {
        const [count] = await sql<Array<{ total: string }>>`
          SELECT COALESCE(SUM(party_size), 0)::text AS total
          FROM guests WHERE event_id = ${event.id} AND rsvp_status = 'confirmed' AND id IS DISTINCT FROM ${existing?.id ?? null}
        `
        if (Number(count.total) + partySize > event.max_capacity) throw new Error('CAPACITY_EXCEEDED')
      }

      if (existing) {
        // En una invitación personalizada se conserva el nombre que cargó el anfitrión.
        await sql`UPDATE guests SET name = CASE WHEN ${guestId !== ''} THEN name ELSE ${name} END, rsvp_status = ${status}, party_size = ${status === 'confirmed' ? partySize : 1},
          notes = ${notes || null}, responded_at = now() WHERE id = ${existing.id}`
        return existing.id
      }

      const [guest] = await sql<Array<{ id: string }>>`
        INSERT INTO guests (event_id, name, rsvp_status, party_size, responded_at, notes, submission_key)
        VALUES (${event.id}, ${name}, ${status}, ${status === 'confirmed' ? partySize : 1}, now(), ${notes || null}, ${submissionKey || null})
        RETURNING id
      `
      return guest.id
    })
    return NextResponse.json({ ok: true, id }, { status: 201, headers: { 'Cache-Control': 'no-store' } })
  } catch (error) {
    const message = error instanceof Error ? error.message : ''
    if (message === 'CAPACITY_EXCEEDED') {
      return NextResponse.json({ error: 'No quedan suficientes lugares disponibles' }, { status: 409 })
    }
    if (message === 'PARTY_TOO_LARGE') {
      return NextResponse.json({ error: 'Tu invitación incluye menos personas. Elegí una cantidad menor.' }, { status: 400 })
    }
    if (message === 'EVENT_NOT_AVAILABLE') {
      return NextResponse.json({ error: 'La invitación no está disponible' }, { status: 404 })
    }
    console.error('Error guardando RSVP:', error)
    return NextResponse.json({ error: 'No pudimos guardar la confirmación' }, { status: 500 })
  }
}
