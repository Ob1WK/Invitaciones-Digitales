import { after } from 'next/server'
import { db } from '@/lib/db'
import { emails } from '@/lib/email'
import { notifyAdmin } from '@/lib/notify'
import { requireClient } from '@/lib/auth/client'
import { OPENINGS, PLANS, THEMES, money } from '@/lib/catalog'
import { approveFree, normalizeCode, redeemCoupon } from '@/lib/coupons'
import { refreshInvitation } from '@/lib/invitation-cache'
export async function POST(req: Request) {
  const auth = await requireClient('checkout')
  if (auth.response) return auth.response
  const body = await req.json().catch(() => null)
  // El diseño y la apertura se eligen en el editor; si llegan acá (flujo anterior) se validan y se aplican.
  const hasDesign = body?.theme !== undefined || body?.opening !== undefined
  if (!PLANS.some(p => p.id === body?.plan) || (hasDesign && (!THEMES.some(t => t.id === body?.theme) || !OPENINGS.some(item => item.id === body?.opening)))) return Response.json({ error: 'Elegí un plan válido.' }, { status: 400 })
  const couponCode = normalizeCode(body?.coupon)
  const sandbox = !!auth.session.adminId
  try {
    let quoted = ''
    let free = false
    let slugs: string[] = []
    await db.begin(async sql => {
      const [account] = await sql`SELECT payment_status FROM accounts WHERE id = ${auth.session.userId} FOR UPDATE`
      if (account.payment_status !== 'draft') throw new Error('Ya tenés un pedido en curso.')
      const [plan] = await sql`SELECT price FROM plans WHERE id = ${body.plan} FOR SHARE`
      const [bank] = await sql`SELECT holder, alias, cbu FROM business_settings WHERE id = true FOR SHARE`
      if (!plan?.price) throw new Error('Todavía estamos preparando los precios y los datos de transferencia.')
      // Con cupón, el importe a transferir es el precio de lista menos el descuento; el uso se consume junto con el pedido.
      const deal = couponCode ? await redeemCoupon(sql, couponCode, Number(plan.price), { sandbox }) : null
      // Si el cupón cubre todo, no hay transferencia y no hacen falta los datos bancarios.
      free = !!deal && deal.final <= 0
      if (!free && (!bank?.holder || !(bank.alias || bank.cbu))) throw new Error('Todavía estamos preparando los precios y los datos de transferencia.')
      quoted = String(deal ? deal.final : plan.price)
      await sql`UPDATE accounts SET plan_id = ${body.plan}, list_price = ${plan.price}, quoted_price = ${quoted}, payment_status = 'pending',
        coupon_id = ${deal?.coupon.id ?? null}, coupon_code = ${deal?.coupon.code ?? null}, discount_amount = ${deal?.discount ?? null}
        WHERE id = ${auth.session.userId}`
      const [event] = await sql`SELECT id FROM events WHERE client_id = ${auth.session.userId} LIMIT 1`
      if (event) {
        await sql`UPDATE events SET event_type = ${body.plan === 'full' ? 'both' : 'invitation'} WHERE id = ${event.id}`
        if (hasDesign) await sql`UPDATE events SET template_id = ${body.theme}, content = jsonb_set(COALESCE(content, '{}'::jsonb), '{opening_style}', to_jsonb(${body.opening}::text), true) WHERE id = ${event.id}`
      } else {
        await sql`INSERT INTO events(client_id, slug, event_name, event_type, template_id, content)
          VALUES (${auth.session.userId}, ${'evento-' + crypto.randomUUID().replace(/-/g, '').slice(0, 10)}, 'Nuestra celebración', ${body.plan === 'full' ? 'both' : 'invitation'}, ${hasDesign ? body.theme : 'boho'}, ${sql.json({ opening_style: hasDesign ? body.opening : 'envelope' })})`
      }
      if (free) slugs = await approveFree(sql, auth.session.userId)
    })
    refreshInvitation(...slugs)
    after(async () => {
      try {
        if (free) await emails.paymentApproved(auth.session.email, '', 'coupon')
        else await emails.orderReceived(auth.session.email, PLANS.find(p => p.id === body.plan)?.name ?? '', money(quoted))
      }
      catch (error) { console.error('No se pudo enviar el pedido por email', error) }
    })
    return Response.json({ ok: true, free })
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
  if (!rows.length) return Response.json({ error: 'No hay un pago pendiente.' }, { status: 409 })
  // En el sandbox no se avisa al administrador: es una prueba.
  if (auth.session.adminId) return Response.json({ ok: true })
  // Aviso al administrador para que no dependa de revisar el panel.
  const adminEmail = process.env.ADMIN_EMAIL
  after(async () => {
    try {
      const [row] = await db<{ full_name: string | null; quoted_price: string | null }[]>`SELECT full_name, quoted_price FROM accounts WHERE id = ${auth.session.userId}`
      const who = row?.full_name || auth.session.email
      const amount = row?.quoted_price ? money(row.quoted_price) : 'importe sin definir'
      if (adminEmail) await emails.paymentReported(adminEmail, who, amount, reference)
      await notifyAdmin({ title: 'Pago avisado', message: `${who} avisó una transferencia por ${amount}. Revisalo y habilitá la invitación.`, path: '/admin', priority: 5, tags: ['moneybag'] })
    } catch (error) { console.error('No se pudo avisar el pago', error) }
  })
  return Response.json({ ok: true })
}
