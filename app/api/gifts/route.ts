import { NextResponse } from 'next/server'
import { requireClient } from '@/lib/auth/client'
import { db } from '@/lib/db'
import { httpUrl } from '@/lib/catalog'

export async function POST(req: Request) {
  const auth = await requireClient('gifts')
  if (auth.response) return auth.response
  const body = await req.json().catch(() => null)
  const name = typeof body?.name === 'string' ? body.name.trim().slice(0, 120) : ''
  if (!name || typeof body?.event_id !== 'string') {
    return NextResponse.json({ error: 'Datos inválidos.' }, { status: 400 })
  }
  for (const field of ['description','price_range','image_url','store_url']) {
    if (body[field] != null && (typeof body[field] !== 'string' || body[field].length > 2000)) return NextResponse.json({ error: 'Datos inválidos.' }, { status: 400 })
  }
  if (['image_url','store_url'].some(key => body[key] && !httpUrl(body[key]))) return NextResponse.json({ error: 'Usá enlaces http o https.' }, { status: 400 })
  const rows = await db`
    INSERT INTO gifts (event_id, name, description, price_range, image_url, store_url)
    SELECT e.id, ${name}, ${body.description?.trim() || null}, ${body.price_range?.trim() || null},
      ${body.image_url?.trim() || null}, ${body.store_url?.trim() || null}
    FROM events e WHERE e.id = ${body.event_id} AND e.client_id = ${auth.session.userId}
    RETURNING *
  `
  if (!rows[0]) return NextResponse.json({ error: 'Evento no encontrado.' }, { status: 404 })
  return NextResponse.json({ gift: rows[0] }, { status: 201 })
}
