import { requireClient } from '@/lib/auth/client'
import { db } from '@/lib/db'
import { parseInvitation } from '@/lib/invitation'
import { slugError } from '@/lib/slug'
import { ensureEvent } from '@/lib/data'
import { refreshInvitation } from '@/lib/invitation-cache'
export async function PUT(req: Request) {
  const auth = await requireClient('editor')
  if (auth.response) return auth.response
  try {
    const body = await req.json()
    const value = parseInvitation(body)
    const nextSlug = typeof body?.slug === 'string' ? body.slug.trim().toLowerCase() : ''
    if (auth.session.plan_id === 'whatsapp' && !value.content.whatsapp) throw new Error('Tu plan necesita un WhatsApp para recibir confirmaciones.')
    const touched: string[] = []
    await ensureEvent(auth.session.userId)
    await db.begin(async sql => {
      const [account] = await sql`SELECT payment_status FROM accounts WHERE id = ${auth.session.userId} FOR SHARE`
      if (account.payment_status === 'suspended') throw new Error('Tu invitación está suspendida.')
      const [event] = await sql`SELECT id, slug FROM events WHERE client_id = ${auth.session.userId} LIMIT 1 FOR UPDATE`
      if (!event) throw new Error('No se encontró tu evento.')
      touched.push(event.slug)
      if (nextSlug && nextSlug !== event.slug) {
        const problem = slugError(nextSlug)
        if (problem) throw new Error(problem)
        const [taken] = await sql`SELECT 1 FROM events WHERE slug = ${nextSlug} AND id <> ${event.id}`
        if (taken) throw new Error('Esa dirección ya está en uso. Elegí otra.')
        await sql`UPDATE events SET slug = ${nextSlug} WHERE id = ${event.id}`
        touched.push(nextSlug)
      }
      const [count] = await sql`SELECT COALESCE(sum(party_size),0)::integer total FROM guests WHERE event_id = ${event.id} AND rsvp_status = 'confirmed'`
      if (value.max_capacity && count.total > value.max_capacity) throw new Error('La capacidad no puede ser menor que las personas ya confirmadas.')
      // Si cambia la fecha, el aviso previo a la eliminación vuelve a corresponder.
      await sql`UPDATE events SET expiry_notified_at = CASE WHEN event_date IS DISTINCT FROM ${value.event_date}::date THEN NULL ELSE expiry_notified_at END,
        event_name = ${value.event_name}, event_date = ${value.event_date}, venue = ${value.venue},
        template_id = ${value.template_id}, primary_color = ${value.primary_color}, secondary_color = ${value.secondary_color},
        max_capacity = ${value.max_capacity}, content = ${sql.json(value.content)}, template_status = 'ready'
        WHERE id = ${event.id}`
    })
    refreshInvitation(...touched)
    return Response.json({ ok: true })
  } catch (error) {
    const message = error instanceof Error && error.message.includes('events_slug_key') ? 'Esa dirección ya está en uso. Elegí otra.' : error instanceof Error ? error.message : 'No pudimos guardar tu invitación.'
    return Response.json({ error: message }, { status: 400 })
  }
}
