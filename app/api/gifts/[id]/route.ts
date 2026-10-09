import { NextResponse } from 'next/server'
import { requireClient } from '@/lib/auth/client'
import { db } from '@/lib/db'

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireClient('gifts')
  if (auth.response) return auth.response
  const { id } = await params
  const body = await req.json().catch(() => null)
  if (body?.status !== 'delivered') return NextResponse.json({ error: 'Estado inválido.' }, { status: 400 })
  const rows = await db`
    UPDATE gifts g SET status = 'delivered', delivered_at = now()
    FROM events e
    WHERE g.id = ${id} AND g.status = 'reserved' AND e.id = g.event_id AND e.client_id = ${auth.session.userId}
    RETURNING g.id
  `
  if (!rows[0]) return NextResponse.json({ error: 'Regalo no encontrado.' }, { status: 404 })
  return NextResponse.json({ ok: true })
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireClient('gifts')
  if (auth.response) return auth.response
  const { id } = await params
  const rows = await db`
    DELETE FROM gifts g USING events e
    WHERE g.id = ${id} AND g.status = 'available'
      AND e.id = g.event_id AND e.client_id = ${auth.session.userId}
    RETURNING g.id
  `
  if (!rows.length) return NextResponse.json({ error: 'Solo se pueden eliminar regalos disponibles.' }, { status: 409 })
  return NextResponse.json({ ok: true })
}
