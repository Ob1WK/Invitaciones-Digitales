import { createClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'

export async function POST(req: Request) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { template_id, primary_color, secondary_color } = await req.json()
  if (!template_id || !primary_color || !secondary_color)
    return NextResponse.json({ error: 'Faltan datos' }, { status: 400 })

  const { error } = await supabase
    .from('events')
    .update({ template_id, primary_color, secondary_color, template_status: 'pending' })
    .eq('client_id', user.id)

  if (error) return NextResponse.json({ error: error.message }, { status: 400 })
  return NextResponse.json({ ok: true })
}
