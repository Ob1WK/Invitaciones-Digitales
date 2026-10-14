import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { allow, clientIp, TOO_MANY } from '@/lib/rate-limit'

function cleanText(value: unknown, maxLength: number) {
  return typeof value === 'string' ? value.trim().slice(0, maxLength) : ''
}

export async function GET(req: Request) {
  const slug = new URL(req.url).searchParams.get('slug')?.trim().toLowerCase()
  if (!slug || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
    return NextResponse.json({ error: 'Slug inválido' }, { status: 400 })
  }

  try {
    const gifts = await db`
      SELECT g.id, g.name, g.description, g.image_url, g.store_url, g.price_range, g.status
      FROM gifts g
      JOIN events e ON e.id = g.event_id
      JOIN accounts a ON a.id = e.client_id
      WHERE e.slug = ${slug} AND e.is_active = true AND a.is_active = true
        AND a.payment_status = 'approved' AND a.plan_id = 'full'
      ORDER BY g.created_at
    `
    return NextResponse.json({ gifts }, { headers: { 'Cache-Control': 'no-store' } })
  } catch (error) {
    console.error('Error cargando regalos:', error)
    return NextResponse.json({ error: 'No pudimos cargar los regalos' }, { status: 500 })
  }
}

export async function POST(req: Request) {
  const body = await req.json().catch(() => null)
  const slug = cleanText(body?.slug, 100).toLowerCase()
  const giftId = cleanText(body?.giftId, 36)
  const reservedBy = cleanText(body?.reservedBy, 120)
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) ||
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(giftId) ||
      reservedBy.length < 2) {
    return NextResponse.json({ error: 'Completá tu nombre para reservar el regalo' }, { status: 400 })
  }

  if (!await allow(`gift-ip:${clientIp(req)}`, 12, 600) || !await allow(`gift-event:${slug}`, 200, 3600)) return NextResponse.json(TOO_MANY, { status: 429 })

  try {
    const rows = await db`
      UPDATE gifts g SET status = 'reserved', reserved_by = ${reservedBy}
      FROM events e, accounts a
      WHERE g.id = ${giftId} AND e.id = g.event_id AND a.id = e.client_id
        AND e.slug = ${slug} AND e.is_active = true AND a.is_active = true
        AND a.payment_status = 'approved' AND a.plan_id = 'full' AND g.status = 'available'
      RETURNING g.id
    `
    if (!rows[0]) return NextResponse.json({ error: 'Este regalo ya fue reservado' }, { status: 409 })
    return NextResponse.json({ ok: true }, { status: 201, headers: { 'Cache-Control': 'no-store' } })
  } catch (error) {
    console.error('Error reservando regalo:', error)
    return NextResponse.json({ error: 'No pudimos reservar el regalo' }, { status: 500 })
  }
}
