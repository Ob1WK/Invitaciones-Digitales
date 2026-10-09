import { NextResponse } from 'next/server'
import { requireAdmin } from '@/lib/auth/admin'
import { db } from '@/lib/db'
import { getSession } from '@/lib/auth/session'

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const denied = await requireAdmin()
  if (denied) return denied
  const { id } = await params
  const body = await req.json().catch(() => null)
  if (!['approved', 'suspended'].includes(body?.payment_status)) {
    return NextResponse.json({ error: 'Estado inválido.' }, { status: 400 })
  }
  const admin = await getSession()
  const rows = await db`UPDATE accounts SET payment_status = ${body.payment_status},
    approved_at = CASE WHEN ${body.payment_status} = 'approved' THEN now() ELSE approved_at END,
    approved_by = CASE WHEN ${body.payment_status} = 'approved' THEN ${admin!.userId}::uuid ELSE approved_by END
    WHERE id = ${id} AND role = 'client' AND plan_id IS NOT NULL
      AND payment_status IN ('pending','approved','suspended') RETURNING id`
  if (!rows.length) return NextResponse.json({ error: 'El cliente todavía no eligió un plan.' }, { status: 409 })
  return NextResponse.json({ ok: true })
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const denied = await requireAdmin()
  if (denied) return denied
  const { id } = await params
  await db`DELETE FROM accounts WHERE id = ${id} AND role = 'client'`
  return NextResponse.json({ ok: true })
}
