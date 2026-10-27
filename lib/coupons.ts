import type { TransactionSql } from 'postgres'

// Cupones de descuento. Las funciones puras sirven también en el navegador; las que reciben `sql` corren dentro de una transacción.

export type Coupon = {
  id: string
  code: string
  kind: 'percent' | 'fixed'
  value: string
  max_uses: number | null
  used_count: number
  expires_at: string | null
  is_active: boolean
}

export const CODE_PATTERN = /^[A-Z0-9_-]{3,32}$/
export const normalizeCode = (value: unknown) => typeof value === 'string' ? value.trim().toUpperCase().replace(/\s+/g, '') : ''

const round = (value: number) => Math.round(value * 100) / 100

// Descuento en pesos que le corresponde a un precio de lista. Nunca supera el precio: un cupón que lo cubre entero deja la invitación gratis.
export function discountFor(coupon: { kind: Coupon['kind']; value: string | number }, price: number) {
  return Math.min(round(coupon.kind === 'percent' ? price * Number(coupon.value) / 100 : Number(coupon.value)), price)
}

export function couponLabel(coupon: { kind: Coupon['kind']; value: string | number }) {
  const value = Number(coupon.value)
  if (coupon.kind === 'percent') return value >= 100 ? 'Gratis' : `${value}%`
  return `$${value.toLocaleString('es-AR')}`
}

// Estado de un cupón para el panel del administrador.
export function couponState(coupon: Pick<Coupon, 'max_uses' | 'used_count' | 'expires_at' | 'is_active'>) {
  if (!coupon.is_active) return { label: 'Pausado', tone: '' }
  if (coupon.expires_at && new Date(coupon.expires_at).getTime() < Date.now()) return { label: 'Vencido', tone: 'red' }
  if (coupon.max_uses !== null && coupon.used_count >= coupon.max_uses) return { label: 'Agotado', tone: 'amber' }
  return { label: 'Activo', tone: 'green' }
}

// Motivo por el que un cupón no se puede usar; null si está todo bien.
export function couponProblem(coupon: Coupon | undefined) {
  if (!coupon) return 'Ese cupón no existe. Revisá que esté bien escrito.'
  if (!coupon.is_active) return 'Ese cupón no está disponible.'
  if (coupon.expires_at && new Date(coupon.expires_at).getTime() < Date.now()) return 'Ese cupón ya venció.'
  if (coupon.max_uses !== null && coupon.used_count >= coupon.max_uses) return 'Ese cupón ya alcanzó su cantidad máxima de usos.'
  return null
}

// Busca el cupón y lo bloquea hasta el final de la transacción para que dos pedidos simultáneos no superen el máximo de usos.
export async function lockCoupon(sql: TransactionSql, code: string) {
  const [coupon] = await sql<Coupon[]>`
    SELECT id, code, kind, value, max_uses, used_count, expires_at, is_active FROM coupons WHERE code = ${code} FOR UPDATE`
  return coupon
}

// Valida y consume un uso. Las cuentas de prueba (sandbox) no gastan usos. Lanza un Error con el motivo si no se puede aplicar.
export async function redeemCoupon(sql: TransactionSql, rawCode: unknown, listPrice: number, { sandbox = false } = {}) {
  const code = normalizeCode(rawCode)
  if (!CODE_PATTERN.test(code)) throw new Error('Ingresá un código de cupón válido.')
  const coupon = await lockCoupon(sql, code)
  const problem = couponProblem(coupon)
  if (problem) throw new Error(problem)
  if (!sandbox) await sql`UPDATE coupons SET used_count = used_count + 1 WHERE id = ${coupon.id}`
  const discount = discountFor(coupon, listPrice)
  return { coupon, discount, final: round(listPrice - discount) }
}

// El cupón cubrió todo el importe: no hay nada para transferir, así que la invitación se habilita sola. Devuelve sus direcciones para actualizar la versión pública.
export async function approveFree(sql: TransactionSql, accountId: string) {
  await sql`UPDATE accounts SET payment_status = 'approved', payment_origin = 'coupon', approved_at = now() WHERE id = ${accountId}`
  const rows = await sql<{ slug: string }[]>`SELECT slug FROM events WHERE client_id = ${accountId}`
  return rows.map(row => row.slug)
}

// Devuelve el uso consumido (el cliente quitó el cupón o cambió de plan).
export async function releaseCoupon(sql: TransactionSql, couponId: string | null, { sandbox = false } = {}) {
  if (couponId && !sandbox) await sql`UPDATE coupons SET used_count = GREATEST(used_count - 1, 0) WHERE id = ${couponId}`
}
