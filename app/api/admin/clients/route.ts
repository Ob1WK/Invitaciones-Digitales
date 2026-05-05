import { createAdminClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'

// POST /api/admin/clients — Crear cliente + evento + enviar magic link
export async function POST(req: Request) {
  const supabase = createAdminClient()
  const body = await req.json()
  const { email, full_name, event_name, event_type, event_date, venue, max_capacity, custom_url, slug } = body

  try {
    // 1. Invitar al usuario (envía magic link automáticamente)
    const { data: invited, error: inviteError } = await supabase.auth.admin.inviteUserByEmail(email, {
      redirectTo: `${process.env.NEXT_PUBLIC_APP_URL ?? ''}/auth/callback`,
    })
    if (inviteError) throw inviteError

    const userId = invited.user.id

    // 2. Crear perfil en clients
    const { error: clientError } = await supabase.from('clients').insert({
      id: userId, email, full_name: full_name || null,
    })
    if (clientError) throw clientError

    // 3. Crear evento
    const { error: eventError } = await supabase.from('events').insert({
      client_id: userId,
      slug: slug || email.split('@')[0],
      event_name,
      event_type,
      event_date: event_date || null,
      venue: venue || null,
      max_capacity: max_capacity ? parseInt(max_capacity) : null,
      custom_url: custom_url || null,
    })
    if (eventError) throw eventError

    return NextResponse.json({ ok: true })
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 400 })
  }
}
