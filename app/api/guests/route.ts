import { createClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'

// GET /api/guests
export async function GET() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const { data } = await supabase.from('guests').select('*').order('created_at')
  return NextResponse.json({ guests: data })
}

// POST /api/guests
export async function POST(req: Request) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { event_id, name, phone } = await req.json()
  const { data: guest, error } = await supabase
    .from('guests').insert({ event_id, name, phone }).select().single()
  if (error) return NextResponse.json({ error: error.message }, { status: 400 })
  return NextResponse.json({ guest })
}
