import { createAdminClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'

function cleanText(value: unknown, maxLength: number) {
  return typeof value === 'string' ? value.trim().slice(0, maxLength) : ''
}

export async function GET(req: Request) {
  const slug = new URL(req.url).searchParams.get('slug')?.trim().toLowerCase()
  if (!slug || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
    return NextResponse.json({ error: 'Slug inválido' }, { status: 400 })
  }

  const supabase = createAdminClient()
  const { data: event } = await supabase
    .from('events')
    .select('id, clients!inner(is_active)')
    .eq('slug', slug)
    .eq('is_active', true)
    .eq('clients.is_active', true)
    .in('event_type', ['gift_list', 'both'])
    .maybeSingle()

  if (!event) {
    return NextResponse.json({ gifts: [] }, { headers: { 'Cache-Control': 'no-store' } })
  }

  const { data: gifts, error } = await supabase
    .from('gifts')
    .select('id, name, description, image_url, price_range, status')
    .eq('event_id', event.id)
    .neq('status', 'delivered')
    .order('created_at', { ascending: true })

  if (error) {
    return NextResponse.json({ error: 'No pudimos cargar los regalos' }, { status: 500 })
  }

  return NextResponse.json({ gifts: gifts ?? [] }, { headers: { 'Cache-Control': 'no-store' } })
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
  const giftId = cleanText(body.giftId, 36)
  const reservedBy = cleanText(body.reservedBy, 120)

  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) ||
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(giftId) ||
      reservedBy.length < 2) {
    return NextResponse.json({ error: 'Completá tu nombre para reservar el regalo' }, { status: 400 })
  }

  const supabase = createAdminClient()
  const { data, error } = await supabase.rpc('reserve_public_gift', {
    p_slug: slug,
    p_gift_id: giftId,
    p_reserved_by: reservedBy,
  })

  if (error) {
    return NextResponse.json({ error: 'No pudimos reservar el regalo' }, { status: 500 })
  }
  if (!data) {
    return NextResponse.json({ error: 'Este regalo ya fue reservado' }, { status: 409 })
  }

  return NextResponse.json({ ok: true }, {
    status: 201,
    headers: { 'Cache-Control': 'no-store' },
  })
}
