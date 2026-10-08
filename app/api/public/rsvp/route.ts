import { NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/server'

const VALID_STATUSES = new Set(['pending', 'confirmed', 'declined'])

function cleanText(value: unknown, maxLength: number) {
  return typeof value === 'string' ? value.trim().slice(0, maxLength) : ''
}

export async function POST(req: Request) {
  if (!req.headers.get('content-type')?.includes('application/json')) {
    return NextResponse.json({ error: 'Se esperaba contenido JSON' }, { status: 415 })
  }

  const body = await req.json().catch(() => null)
  if (!body || typeof body !== 'object') {
    return NextResponse.json({ error: 'Solicitud inválida' }, { status: 400 })
  }

  const slug = cleanText(body.slug, 100).toLowerCase()
  const name = cleanText(body.name, 120)
  const status = cleanText(body.status, 20)
  const notes = cleanText(body.notes, 500)
  const partySize = Number(body.partySize)

  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) || name.length < 2 || !VALID_STATUSES.has(status)) {
    return NextResponse.json({ error: 'Completá nombre y asistencia correctamente' }, { status: 400 })
  }
  if (!Number.isInteger(partySize) || partySize < 1 || partySize > 20) {
    return NextResponse.json({ error: 'La cantidad de personas no es válida' }, { status: 400 })
  }

  const supabase = createAdminClient()
  const { data, error } = await supabase.rpc('submit_public_rsvp', {
    p_slug: slug,
    p_name: name,
    p_status: status,
    p_party_size: status === 'confirmed' ? partySize : 1,
    p_notes: notes || null,
  })

  if (error) {
    if (error.message.includes('CAPACITY_EXCEEDED')) {
      return NextResponse.json({ error: 'No quedan suficientes lugares disponibles' }, { status: 409 })
    }
    if (error.message.includes('EVENT_NOT_AVAILABLE')) {
      return NextResponse.json({ error: 'La invitación no está disponible' }, { status: 404 })
    }
    return NextResponse.json({ error: 'No pudimos guardar la confirmación' }, { status: 500 })
  }

  return NextResponse.json({ ok: true, id: data }, {
    status: 201,
    headers: { 'Cache-Control': 'no-store' },
  })
}
