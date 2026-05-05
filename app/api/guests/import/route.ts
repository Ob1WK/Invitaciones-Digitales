import { createClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'

// POST /api/guests/import — Bulk import desde Excel
export async function POST(req: Request) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { event_id, guests } = await req.json()
  if (!Array.isArray(guests) || guests.length === 0) {
    return NextResponse.json({ error: 'No guests provided' }, { status: 400 })
  }

  const rows = guests.map(g => ({ event_id, name: g.name, phone: g.phone || null }))
  const { data, error } = await supabase.from('guests').insert(rows).select()
  if (error) return NextResponse.json({ error: error.message }, { status: 400 })
  return NextResponse.json({ guests: data })
}
