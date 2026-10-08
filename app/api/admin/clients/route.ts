import { createAdminClient } from '@/lib/supabase/server'
import { requireAdmin } from '@/lib/auth/admin'
import { NextResponse } from 'next/server'

// POST /api/admin/clients — Crear cliente + evento + enviar magic link
export async function POST(req: Request) {
  const denied = await requireAdmin()
  if (denied) return denied

  const supabase = createAdminClient()
  const body = await req.json()
  const { email, password, full_name, event_name, event_type, event_date, venue, max_capacity, custom_url, slug } = body
  
  try {
    // 1. Crear el usuario directamente con contraseña y marcarlo como confirmado
    const { data: created, error: createError } = await supabase.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { full_name }
    })
    
    if (createError) throw createError

    const userId = created.user.id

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
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'No se pudo crear el cliente'
    return NextResponse.json({ error: message }, { status: 400 })
  }
}
