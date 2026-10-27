import { NextResponse } from 'next/server'
import { requireAdmin } from '@/lib/auth/admin'
import { db } from '@/lib/db'
import { getSession } from '@/lib/auth/session'
import { refreshInvitation } from '@/lib/invitation-cache'
import { emails } from '@/lib/email'
import { PLANS } from '@/lib/catalog'
import { releaseCoupon } from '@/lib/coupons'
import { ensureEventIn } from '@/lib/data'
import { after } from 'next/server'

class Refused extends Error {}

// Habilitar o suspender una cuenta.
//  - approved: confirma el pago. El administrador puede indicar el plan, cómo se abonó (origin: 'transfer' o 'gift') y el importe cobrado,
//    incluso si el cliente todavía no hizo el pedido. Un regalo queda sin importe.
//  - suspended: pausa la invitación.
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const denied = await requireAdmin()
  if (denied) return denied
  const { id } = await params
  const body = await req.json().catch(() => null)
  if (!['approved', 'suspended'].includes(body?.payment_status)) {
    return NextResponse.json({ error: 'Estado inválido.' }, { status: 400 })
  }
  const origin: 'transfer' | 'gift' | null = body.origin === 'gift' || body.origin === 'transfer' ? body.origin : null
  const requestedPlan = typeof body.plan_id === 'string' && body.plan_id ? body.plan_id : null
  const hasAmount = body.amount !== undefined && body.amount !== null && body.amount !== ''
  const amount = hasAmount ? Number(body.amount) : null
  if (body.origin !== undefined && !origin) return NextResponse.json({ error: 'Indicá si el cliente pagó o si es un regalo.' }, { status: 400 })
  if (requestedPlan && !PLANS.some(plan => plan.id === requestedPlan)) return NextResponse.json({ error: 'Elegí un plan válido.' }, { status: 400 })
  if (amount !== null && (!Number.isFinite(amount) || amount < 0 || amount >= 1e9)) return NextResponse.json({ error: 'El importe no es válido.' }, { status: 400 })

  const admin = await getSession()
  try {
    const result = await db.begin(async sql => {
      const [account] = await sql<{ email: string; full_name: string | null; plan_id: string | null; payment_status: string; quoted_price: string | null; payment_origin: string | null; coupon_id: string | null; is_sandbox: boolean }[]>`
        SELECT email, full_name, plan_id, payment_status, quoted_price, payment_origin, coupon_id, is_sandbox
        FROM accounts WHERE id = ${id} AND role = 'client' FOR UPDATE`
      if (!account) throw new Refused('El cliente no existe.')

      if (body.payment_status === 'suspended') {
        if (!account.plan_id || account.payment_status === 'draft') throw new Refused('El cliente todavía no eligió un plan.')
        await sql`UPDATE accounts SET payment_status = 'suspended' WHERE id = ${id}`
      } else {
        const planId = requestedPlan ?? account.plan_id
        if (!planId) throw new Refused('Elegí el plan que se le habilita al cliente.')
        // Pedido nuevo o cambio de plan: se toma el precio vigente y se deja de lado el cupón del pedido anterior.
        const changed = account.payment_status === 'draft' || planId !== account.plan_id
        const finalOrigin = origin ?? (account.payment_origin === 'gift' || account.payment_origin === 'coupon' ? account.payment_origin : 'transfer')
        let listPrice: number | null = null
        if (changed) {
          const [plan] = await sql<{ price: string | null }[]>`SELECT price FROM plans WHERE id = ${planId}`
          listPrice = plan?.price ? Number(plan.price) : null
        }
        let quoted: number | null
        if (finalOrigin === 'gift') quoted = 0
        else if (amount !== null) quoted = amount
        else if (changed) quoted = listPrice
        else quoted = account.quoted_price === null ? null : Number(account.quoted_price)
        if (finalOrigin === 'transfer' && quoted === null) throw new Refused('Todavía no hay un precio para ese plan. Indicá el importe cobrado.')

        const dropCoupon = !!account.coupon_id && (changed || finalOrigin === 'gift')
        if (dropCoupon) await releaseCoupon(sql, account.coupon_id, { sandbox: account.is_sandbox })
        await sql`UPDATE accounts SET plan_id = ${planId}, payment_status = 'approved', payment_origin = ${finalOrigin}, quoted_price = ${quoted},
          list_price = CASE WHEN ${changed} THEN ${listPrice} ELSE list_price END,
          coupon_id = CASE WHEN ${dropCoupon} THEN NULL ELSE coupon_id END,
          coupon_code = CASE WHEN ${dropCoupon} THEN NULL ELSE coupon_code END,
          discount_amount = CASE WHEN ${dropCoupon} THEN NULL ELSE discount_amount END,
          approved_at = now(), approved_by = ${admin!.userId}::uuid
          WHERE id = ${id}`
        // Sin pedido previo la invitación se crea acá; el plan define si lleva lista de regalos.
        await ensureEventIn(sql, id)
        if (changed) await sql`UPDATE events SET event_type = ${planId === 'full' ? 'both' : 'invitation'} WHERE client_id = ${id}`
        account.payment_origin = finalOrigin
      }
      const slugs = await sql<{ slug: string }[]>`SELECT slug FROM events WHERE client_id = ${id}`
      return { account, slugs: slugs.map(row => row.slug) }
    })
    refreshInvitation(...result.slugs)
    after(async () => {
      try {
        if (body.payment_status === 'approved') await emails.paymentApproved(result.account.email, result.account.full_name ?? '', result.account.payment_origin === 'gift' ? 'gift' : result.account.payment_origin === 'coupon' ? 'coupon' : 'paid')
        else await emails.paymentSuspended(result.account.email)
      } catch (error) { console.error('No se pudo avisar al cliente', error) }
    })
    return NextResponse.json({ ok: true })
  } catch (error) {
    if (error instanceof Refused) return NextResponse.json({ error: error.message }, { status: 409 })
    throw error
  }
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const denied = await requireAdmin()
  if (denied) return denied
  const { id } = await params
  const slugs = await db<{ slug: string }[]>`SELECT slug FROM events WHERE client_id = ${id}`
  await db`DELETE FROM accounts WHERE id = ${id} AND role = 'client'`
  refreshInvitation(...slugs.map(row => row.slug))
  return NextResponse.json({ ok: true })
}
