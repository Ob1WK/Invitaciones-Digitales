import { createClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'

export async function POST(req: Request) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { event_id, name, description, price_range, image_url } = await req.json()
  const { data: gift, error } = await supabase
    .from('gifts').insert({ event_id, name, description: description || null, price_range: price_range || null, image_url: image_url || null })
    .select().single()
  if (error) return NextResponse.json({ error: error.message }, { status: 400 })
  return NextResponse.json({ gift })
}
