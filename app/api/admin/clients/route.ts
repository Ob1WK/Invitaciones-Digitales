import { NextResponse } from 'next/server'
import { requireAdmin } from '@/lib/auth/admin'
import { db } from '@/lib/db'
import { slugError } from '@/lib/slug'

const EVENT_TYPES = new Set(['invitation', 'gift_list', 'both'])

export async function POST(req: Request) {
  const denied = await requireAdmin()
  if (denied) return denied

  const body = await req.json().catch(() => null)
  const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : ''
  const password = typeof body?.password === 'string' ? body.password : ''
  const fullName = typeof body?.full_name === 'string' ? body.full_name.trim().slice(0, 120) : ''
  const eventName = typeof body?.event_name === 'string' ? body.event_name.trim().slice(0, 160) : ''
  const eventType = typeof body?.event_type === 'string' ? body.event_type : ''
  const slug = typeof body?.slug === 'string' ? body.slug.trim().toLowerCase() : ''
  const maxCapacity = body?.max_capacity ? Number(body.max_capacity) : null

  if (!email || !email.includes('@') || password.length < 8 || Buffer.byteLength(password) > 72 || !eventName ||
      !EVENT_TYPES.has(eventType)) {
    return NextResponse.json({ error: 'Revisá los datos obligatorios. La contraseña debe tener 8 caracteres o más.' }, { status: 400 })
  }
  const slugProblem = slugError(slug)
  if (slugProblem) return NextResponse.json({ error: slugProblem }, { status: 400 })
  if (maxCapacity !== null && (!Number.isInteger(maxCapacity) || maxCapacity < 1)) {
    return NextResponse.json({ error: 'La capacidad máxima no es válida.' }, { status: 400 })
  }

  try {
    await db.begin(async sql => {
      const [account] = await sql<Array<{ id: string }>>`
        INSERT INTO accounts (email, password_hash, role, full_name)
        VALUES (${email}, crypt(${password}, gen_salt('bf', 12)), 'client', ${fullName || null})
        RETURNING id
      `
      await sql`
        INSERT INTO events (client_id, slug, event_name, event_type, event_date, venue, max_capacity, custom_url)
        VALUES (
          ${account.id}, ${slug}, ${eventName}, ${eventType},
          ${body.event_date || null}, ${body.venue?.trim() || null}, ${maxCapacity}, ${body.custom_url?.trim() || null}
        )
      `
    })
    return NextResponse.json({ ok: true }, { status: 201 })
  } catch (error) {
    console.error('Error creando cliente:', error)
    const message = error instanceof Error && error.message.includes('accounts_email_unique')
      ? 'Ya existe una cuenta con ese email.'
      : error instanceof Error && error.message.includes('events_slug_key')
        ? 'Ese identificador de URL ya está en uso.'
        : 'No se pudo crear el cliente.'
    return NextResponse.json({ error: message }, { status: 400 })
  }
}
