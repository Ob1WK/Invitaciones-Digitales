import { requireClient } from '@/lib/auth/client'
import { db } from '@/lib/db'
import { parseInvitation } from '@/lib/invitation'
export async function PUT(req: Request) {
  const auth = await requireClient()
  if (auth.response) return auth.response
  try {
    const body = await req.json()
    const value = parseInvitation(body)
    if (auth.session.plan_id === 'whatsapp' && !value.content.whatsapp) throw new Error('Tu plan necesita un WhatsApp para recibir confirmaciones.')
    await db.begin(async sql => {
      const [account] = await sql`SELECT payment_status FROM accounts WHERE id = ${auth.session.userId} FOR SHARE`
      if (account.payment_status !== 'approved') throw new Error('Tu invitación está suspendida.')
      const [event] = await sql`SELECT id FROM events WHERE client_id = ${auth.session.userId} LIMIT 1 FOR UPDATE`
      if (!event) throw new Error('No se encontró tu evento.')
      const [count] = await sql`SELECT COALESCE(sum(party_size),0)::integer total FROM guests WHERE event_id = ${event.id} AND rsvp_status = 'confirmed'`
      if (value.max_capacity && count.total > value.max_capacity) throw new Error('La capacidad no puede ser menor que las personas ya confirmadas.')
      await sql`UPDATE events SET event_name = ${value.event_name}, event_date = ${value.event_date}, venue = ${value.venue},
        template_id = ${value.template_id}, primary_color = ${value.primary_color}, secondary_color = ${value.secondary_color},
        max_capacity = ${value.max_capacity}, content = ${sql.json(value.content)}, template_status = 'ready'
        WHERE id = ${event.id}`
    })
    return Response.json({ ok: true })
  } catch (error) { return Response.json({ error: error instanceof Error ? error.message : 'No pudimos guardar tu invitación.' }, { status: 400 }) }
}
