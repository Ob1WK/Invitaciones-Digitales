import { requireAdmin } from '@/lib/auth/admin'
import { db } from '@/lib/db'
import { CODE_PATTERN, normalizeCode } from '@/lib/coupons'

export async function POST(req: Request) {
  const denied = await requireAdmin()
  if (denied) return denied
  const body = await req.json().catch(() => null)
  const code = normalizeCode(body?.code)
  const kind = body?.kind
  const value = Number(body?.value)
  const maxUses = body?.max_uses === '' || body?.max_uses == null ? null : Number(body.max_uses)
  const expires = typeof body?.expires_at === 'string' && body.expires_at ? body.expires_at : null
  const note = typeof body?.note === 'string' ? body.note.trim().slice(0, 200) : ''

  if (!CODE_PATTERN.test(code)) return Response.json({ error: 'El código debe tener entre 3 y 32 caracteres: letras, números, guion o guion bajo.' }, { status: 400 })
  if (kind !== 'percent' && kind !== 'fixed') return Response.json({ error: 'Elegí si el descuento es un porcentaje o un monto.' }, { status: 400 })
  if (!Number.isFinite(value) || value <= 0 || (kind === 'percent' && value >= 100) || value >= 1e9) {
    return Response.json({ error: kind === 'percent' ? 'El porcentaje debe ser mayor que 0 y menor que 100.' : 'El monto debe ser mayor que 0.' }, { status: 400 })
  }
  if (maxUses !== null && (!Number.isInteger(maxUses) || maxUses < 1 || maxUses > 1e6)) return Response.json({ error: 'La cantidad de usos debe ser un número entero mayor que 0, o vacío para ilimitado.' }, { status: 400 })
  // El cupón vale hasta el final del día elegido, en horario de Argentina.
  if (expires !== null && (!/^\d{4}-\d{2}-\d{2}$/.test(expires) || Number.isNaN(new Date(`${expires}T23:59:59-03:00`).getTime()))) return Response.json({ error: 'La fecha de vencimiento no es válida.' }, { status: 400 })

  try {
    const [coupon] = await db`
      INSERT INTO coupons (code, kind, value, max_uses, expires_at, note)
      VALUES (${code}, ${kind}, ${value}, ${maxUses}, ${expires ? `${expires}T23:59:59-03:00` : null}, ${note || null})
      RETURNING id`
    return Response.json({ ok: true, id: coupon.id })
  } catch (error) {
    if ((error as { code?: string }).code === '23505') return Response.json({ error: 'Ya existe un cupón con ese código.' }, { status: 409 })
    throw error
  }
}
