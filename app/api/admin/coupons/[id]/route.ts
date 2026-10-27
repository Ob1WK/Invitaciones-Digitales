import { requireAdmin } from '@/lib/auth/admin'
import { db } from '@/lib/db'

const UUID = /^[0-9a-f-]{36}$/i

// Pausar o reactivar un cupón. Los pedidos que ya lo usaron conservan su descuento.
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const denied = await requireAdmin()
  if (denied) return denied
  const { id } = await params
  const body = await req.json().catch(() => null)
  if (!UUID.test(id) || typeof body?.is_active !== 'boolean') return Response.json({ error: 'Datos inválidos.' }, { status: 400 })
  const rows = await db`UPDATE coupons SET is_active = ${body.is_active} WHERE id = ${id} RETURNING id`
  if (!rows.length) return Response.json({ error: 'El cupón no existe.' }, { status: 404 })
  return Response.json({ ok: true })
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const denied = await requireAdmin()
  if (denied) return denied
  const { id } = await params
  if (!UUID.test(id)) return Response.json({ error: 'Datos inválidos.' }, { status: 400 })
  await db`DELETE FROM coupons WHERE id = ${id}`
  return Response.json({ ok: true })
}
