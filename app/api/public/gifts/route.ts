// @ts-nocheck
import { createAdminClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url)
  const slug = searchParams.get('slug')

  if (!slug) {
    return NextResponse.json({ error: 'Slug is required' }, { status: 400 })
  }

  const supabase = createAdminClient()

  try {
    // 1. Buscar el evento por slug para tener el id del cliente
    const { data: event, error: eventError } = await supabase
      .from('events')
      .select('client_id')
      .eq('slug', slug)
      .single()

    if (eventError || !event) {
      return NextResponse.json({ gifts: [] })
    }

    // 2. Buscar el evento completo para tener su id
    const { data: fullEvent } = await supabase
      .from('events')
      .select('id')
      .eq('slug', slug)
      .single()

    // 3. Traer los regalos del evento
    const { data: gifts, error: giftError } = await supabase
      .from('gifts')
      .select('*')
      .eq('event_id', fullEvent?.id)
      .order('created_at', { ascending: true })

    if (giftError) throw giftError

    return NextResponse.json({ gifts })
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}
