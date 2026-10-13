import { db } from '@/lib/db'
import { requireClient } from '@/lib/auth/client'
import { OPENINGS, PLANS, THEMES } from '@/lib/catalog'
export async function POST(req: Request) {
  const auth = await requireClient('checkout')
  if (auth.response) return auth.response
  const body = await req.json().catch(() => null)
  if (!PLANS.some(p => p.id === body?.plan) || !THEMES.some(t => t.id === body?.theme) || !OPENINGS.some(item => item.id === body?.opening)) return Response.json({ error: 'Elegí un plan, un tema y una apertura.' }, { status: 400 })
  try {
    await db.begin(async sql => {
      const [account] = await sql`SELECT payment_status FROM accounts WHERE id = ${auth.session.userId} FOR UPDATE`
      if (account.payment_status !== 'draft') throw new Error('Ya tenés un pedido en curso.')
      const [plan] = await sql`SELECT price FROM plans WHERE id = ${body.plan} FOR SHARE`
      const [bank] = await sql`SELECT holder, alias, cbu FROM business_settings WHERE id = true FOR SHARE`
      if (!plan?.price || !bank?.holder || !(bank.alias || bank.cbu)) throw new Error('Todavía estamos preparando los precios y los datos de transferencia.')
      await sql`UPDATE accounts SET plan_id = ${body.plan}, quoted_price = ${plan.price}, payment_status = 'pending' WHERE id = ${auth.session.userId}`
      const [event] = await sql`SELECT id FROM events WHERE client_id = ${auth.session.userId} LIMIT 1`
      if (event) {
        await sql`UPDATE events SET template_id = ${body.theme}, content = jsonb_set(COALESCE(content, '{}'::jsonb), '{opening_style}', to_jsonb(${body.opening}::text), true) WHERE id = ${event.id}`
      } else {
        await sql`INSERT INTO events(client_id, slug, event_name, event_type, template_id, content)
          VALUES (${auth.session.userId}, ${'evento-' + crypto.randomUUID().replace(/-/g, '').slice(0, 10)}, 'Nuestra celebración', ${body.plan === 'full' ? 'both' : 'invitation'}, ${body.theme}, ${sql.json({ opening_style: body.opening })})`
      }
    })
    return Response.json({ ok: true })
  } catch (err) { return Response.json({ error: err instanceof Error ? err.message : 'No pudimos guardar tu elección.' }, { status: 409 }) }
}
export async function PATCH(req: Request) {
  const auth = await requireClient('checkout')
  if (auth.response) return auth.response
  const body = await req.json().catch(() => null)
  const reference = typeof body?.reference === 'string' ? body.reference.trim() : ''
  if (reference.length < 4 || reference.length > 200) return Response.json({ error: 'Ingresá el titular y la referencia de tu transferencia.' }, { status: 400 })
  const rows = await db`UPDATE accounts SET payment_reference = ${reference}, payment_reported_at = now()
    WHERE id = ${auth.session.userId} AND payment_status = 'pending' RETURNING id`
  return rows.length ? Response.json({ ok: true }) : Response.json({ error: 'No hay un pago pendiente.' }, { status: 409 })
}
