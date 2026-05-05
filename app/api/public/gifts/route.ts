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

    // 2. Traer los regalos de ese cliente
    const { data: gifts, error: giftError } = await supabase
      .from('gifts')
      .select('*')
      .eq('client_id', event.client_id)
      .order('price', { ascending: true })

    if (giftError) throw giftError

    return NextResponse.json({ gifts })
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}
