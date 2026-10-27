import { after } from 'next/server'
import { db } from '@/lib/db'
import { emails } from '@/lib/email'
import { requireClient } from '@/lib/auth/client'
import { PLANS } from '@/lib/catalog'
import { approveFree, CODE_PATTERN, couponProblem, discountFor, lockCoupon, normalizeCode, redeemCoupon, releaseCoupon } from '@/lib/coupons'
import { refreshInvitation } from '@/lib/invitation-cache'
import { allow, TOO_MANY } from '@/lib/rate-limit'

// Aplicar un cupón:
//  - Sin pedido todavía: solo lo verifica contra el plan elegido y devuelve el descuento (se consume al hacer el pedido).
//  - Pedido sin pago avisado: lo aplica y recalcula el importe a transferir.
export async function POST(req: Request) {
  const auth = await requireClient('checkout')
  if (auth.response) return auth.response
  const body = await req.json().catch(() => null)
  const code = normalizeCode(body?.code)
  if (!CODE_PATTERN.test(code)) return Response.json({ error: 'Ingresá un código de cupón válido.' }, { status: 400 })
  // Freno para que nadie pruebe códigos al azar.
  if (!await allow(`coupon:${auth.session.userId}`, 20, 3600)) return Response.json(TOO_MANY, { status: 429 })
  const sandbox = !!auth.session.adminId

  try {
    const result = await db.begin(async sql => {
      const [account] = await sql<{ payment_status: string; plan_id: string | null; list_price: string | null; quoted_price: string | null; payment_reported_at: string | null; coupon_id: string | null }[]>`
        SELECT payment_status, plan_id, list_price, quoted_price, payment_reported_at, coupon_id FROM accounts WHERE id = ${auth.session.userId} FOR UPDATE`

      if (account.payment_status === 'draft') {
        const plan = typeof body?.plan === 'string' ? body.plan : ''
        if (!PLANS.some(item => item.id === plan)) throw new Error('Elegí un plan válido.')
        const [row] = await sql<{ price: string | null }[]>`SELECT price FROM plans WHERE id = ${plan}`
        if (!row?.price) throw new Error('Todavía estamos preparando los precios.')
        const coupon = await lockCoupon(sql, code)
        const problem = couponProblem(coupon)
        if (problem) throw new Error(problem)
        const discount = discountFor(coupon, Number(row.price))
        return { code: coupon.code, kind: coupon.kind, value: Number(coupon.value), discount, final: Number(row.price) - discount, applied: false, slugs: [] as string[] }
      }

      if (account.payment_status !== 'pending' || account.payment_reported_at) throw new Error('El cupón se aplica antes de avisar el pago.')
      if (account.coupon_id) throw new Error('Ya aplicaste un cupón. Quitalo primero para usar otro.')
      // Pedidos anteriores a los cupones no guardaron el precio de lista: se usa el importe que se les cotizó.
      const listPrice = account.list_price ?? account.quoted_price
      if (!listPrice) throw new Error('No pudimos calcular el descuento. Escribinos y lo resolvemos.')
      const { coupon, discount, final } = await redeemCoupon(sql, code, Number(listPrice), { sandbox })
      await sql`UPDATE accounts SET coupon_id = ${coupon.id}, coupon_code = ${coupon.code}, discount_amount = ${discount}, list_price = ${listPrice}, quoted_price = ${final}
        WHERE id = ${auth.session.userId}`
      // Un cupón que cubre todo el importe habilita la invitación en el acto: no queda nada para transferir.
      const slugs = final <= 0 ? await approveFree(sql, auth.session.userId) : []
      return { code: coupon.code, kind: coupon.kind, value: Number(coupon.value), discount, final, applied: true, slugs }
    })
    refreshInvitation(...result.slugs)
    if (result.applied && result.final <= 0) {
      after(async () => {
        try { await emails.paymentApproved(auth.session.email, '', 'coupon') }
        catch (error) { console.error('No se pudo avisar la habilitación', error) }
      })
    }
    return Response.json({ ok: true, code: result.code, kind: result.kind, value: result.value, discount: result.discount, final: result.final, applied: result.applied })
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : 'No pudimos aplicar el cupón.' }, { status: 409 })
  }
}

// Quita el cupón de un pedido que todavía no tiene el pago avisado: vuelve al precio de lista.
export async function DELETE() {
  const auth = await requireClient('checkout')
  if (auth.response) return auth.response
  const sandbox = !!auth.session.adminId
  const removed = await db.begin(async sql => {
    const [account] = await sql<{ coupon_id: string | null; list_price: string | null }[]>`
      SELECT coupon_id, list_price FROM accounts
      WHERE id = ${auth.session.userId} AND payment_status = 'pending' AND payment_reported_at IS NULL AND coupon_code IS NOT NULL FOR UPDATE`
    if (!account) return false
    await releaseCoupon(sql, account.coupon_id, { sandbox })
    await sql`UPDATE accounts SET coupon_id = NULL, coupon_code = NULL, discount_amount = NULL, quoted_price = COALESCE(list_price, quoted_price)
      WHERE id = ${auth.session.userId}`
    return true
  })
  if (!removed) return Response.json({ error: 'No hay un cupón para quitar.' }, { status: 409 })
  return Response.json({ ok: true })
}
