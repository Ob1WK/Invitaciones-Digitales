import { after } from 'next/server'
import { db } from '@/lib/db'
import { requireClient } from '@/lib/auth/client'
import { PLANS, money } from '@/lib/catalog'
import { emails } from '@/lib/email'
import { notifyAdmin } from '@/lib/notify'
import { allow, TOO_MANY } from '@/lib/rate-limit'
import { approveFree, discountFor, lockCoupon, releaseCoupon } from '@/lib/coupons'
import { refreshInvitation } from '@/lib/invitation-cache'

const RANK: Record<string, number> = { whatsapp: 1, panel: 2, full: 3 }
const eventType = (plan: string) => plan === 'full' ? 'both' : 'invitation'

// Cambio de plan:
//  - Pedido todavía sin pago avisado: se cambia libremente al precio vigente.
//  - Invitación habilitada: solo se puede mejorar, abonando la diferencia que el administrador verifica.
export async function POST(req: Request) {
  const auth = await requireClient('checkout')
  if (auth.response) return auth.response
  const body = await req.json().catch(() => null)
  const plan = typeof body?.plan === 'string' ? body.plan : ''
  if (!PLANS.some(item => item.id === plan)) return Response.json({ error: 'Elegí un plan válido.' }, { status: 400 })
  if (!await allow(`plan:${auth.session.userId}`, 20, 3600)) return Response.json(TOO_MANY, { status: 429 })

  try {
    const result = await db.begin(async sql => {
      const [account] = await sql<{ payment_status: string; plan_id: string | null; quoted_price: string | null; payment_reported_at: string | null; payment_origin: string | null; coupon_id: string | null }[]>`
        SELECT payment_status, plan_id, quoted_price, payment_reported_at, payment_origin, coupon_id FROM accounts WHERE id = ${auth.session.userId} FOR UPDATE`
      const [target] = await sql<{ price: string | null }[]>`SELECT price FROM plans WHERE id = ${plan} FOR SHARE`
      if (!target?.price) throw new Error('Todavía estamos preparando los precios. Probá más tarde.')
      if (account.plan_id === plan) throw new Error('Ya tenés ese plan.')

      if (account.payment_status === 'pending') {
        if (account.payment_reported_at) throw new Error('Ya avisaste tu pago. Para cambiar de plan escribinos y lo resolvemos.')
        // El cupón acompaña el cambio de plan; si ya no existe, se devuelve el uso.
        let price = Number(target.price)
        let discount: number | null = null
        if (account.coupon_id) {
          const [row] = await sql<{ code: string }[]>`SELECT code FROM coupons WHERE id = ${account.coupon_id}`
          const coupon = row ? await lockCoupon(sql, row.code) : undefined
          if (coupon) { discount = discountFor(coupon, price); price -= discount }
          else {
            await releaseCoupon(sql, account.coupon_id, { sandbox: !!auth.session.adminId })
            await sql`UPDATE accounts SET coupon_id = NULL, coupon_code = NULL, discount_amount = NULL WHERE id = ${auth.session.userId}`
          }
        }
        await sql`UPDATE accounts SET plan_id = ${plan}, list_price = ${target.price}, quoted_price = ${price}, discount_amount = ${discount} WHERE id = ${auth.session.userId}`
        await sql`UPDATE events SET event_type = ${eventType(plan)} WHERE client_id = ${auth.session.userId}`
        // Con el nuevo plan el cupón puede cubrirlo entero: se habilita en el acto.
        const slugs = account.coupon_id && price <= 0 ? await approveFree(sql, auth.session.userId) : []
        return { kind: 'changed' as const, price: String(price), free: price <= 0, slugs }
      }

      if (account.payment_status === 'approved') {
        if ((RANK[plan] ?? 0) <= (RANK[account.plan_id ?? ''] ?? 0)) throw new Error('Solo se puede pasar a un plan superior. Si necesitás otro cambio, escribinos.')
        const [current] = await sql<{ price: string | null }[]>`SELECT price FROM plans WHERE id = ${account.plan_id} FOR SHARE`
        // Un plan regalado no tiene importe pagado: la diferencia se calcula sobre el precio del plan actual.
        const paid = account.payment_origin === 'gift' || account.payment_origin === 'coupon' ? Number(current?.price ?? 0) : Number(account.quoted_price ?? current?.price ?? 0)
        const difference = Number(target.price) - paid
        if (!(difference > 0)) throw new Error('No pudimos calcular la diferencia. Escribinos y lo resolvemos.')
        await sql`UPDATE accounts SET upgrade_plan_id = ${plan}, upgrade_price = ${difference}, upgrade_requested_at = now(),
          upgrade_reference = NULL, upgrade_reported_at = NULL WHERE id = ${auth.session.userId}`
        return { kind: 'upgrade' as const, price: String(difference), free: false, slugs: [] as string[] }
      }
      throw new Error('Primero elegí tu plan y diseño para hacer el pedido.')
    })
    refreshInvitation(...result.slugs)
    return Response.json({ ok: true, kind: result.kind, price: result.price, free: result.free })
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : 'No pudimos cambiar el plan.' }, { status: 409 })
  }
}

// El cliente avisa la transferencia de la diferencia.
export async function PATCH(req: Request) {
  const auth = await requireClient('checkout')
  if (auth.response) return auth.response
  const body = await req.json().catch(() => null)
  const reference = typeof body?.reference === 'string' ? body.reference.trim() : ''
  if (reference.length < 4 || reference.length > 200) return Response.json({ error: 'Ingresá el titular y la referencia de tu transferencia.' }, { status: 400 })
  const rows = await db<{ full_name: string | null; upgrade_plan_id: string; upgrade_price: string }[]>`
    UPDATE accounts SET upgrade_reference = ${reference}, upgrade_reported_at = now()
    WHERE id = ${auth.session.userId} AND upgrade_plan_id IS NOT NULL AND payment_status = 'approved'
    RETURNING full_name, upgrade_plan_id, upgrade_price`
  if (!rows.length) return Response.json({ error: 'No hay una mejora de plan pendiente.' }, { status: 409 })
  const adminEmail = process.env.ADMIN_EMAIL
  const row = rows[0]
  // En el sandbox no se avisa al administrador: es una prueba.
  if (auth.session.adminId) return Response.json({ ok: true })
  after(async () => {
    try {
      const who = row.full_name || auth.session.email
      const planName = PLANS.find(item => item.id === row.upgrade_plan_id)?.name ?? ''
      if (adminEmail) await emails.upgradeReported(adminEmail, who, planName, money(row.upgrade_price), reference)
      await notifyAdmin({ title: 'Mejora de plan avisada', message: `${who} pasa al plan ${planName} y avisó ${money(row.upgrade_price)}.`, path: '/admin', priority: 5, tags: ['moneybag'] })
    }
    catch (error) { console.error('No se pudo avisar la mejora de plan', error) }
  })
  return Response.json({ ok: true })
}

// Cancela una mejora que todavía no se pagó.
export async function DELETE() {
  const auth = await requireClient('checkout')
  if (auth.response) return auth.response
  const rows = await db`
    UPDATE accounts SET upgrade_plan_id = NULL, upgrade_price = NULL, upgrade_requested_at = NULL, upgrade_reference = NULL, upgrade_reported_at = NULL
    WHERE id = ${auth.session.userId} AND upgrade_plan_id IS NOT NULL AND upgrade_reported_at IS NULL RETURNING id`
  if (!rows.length) return Response.json({ error: 'No se puede cancelar: ya avisaste el pago o no hay una mejora pendiente.' }, { status: 409 })
  return Response.json({ ok: true })
}
