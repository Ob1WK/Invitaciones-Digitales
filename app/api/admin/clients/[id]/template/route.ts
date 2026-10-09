import { NextResponse } from 'next/server'
import { requireAdmin } from '@/lib/auth/admin'
import { db } from '@/lib/db'

export async function PATCH(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const denied = await requireAdmin()
  if (denied) return denied
  const { id } = await params
  await db`UPDATE events SET template_status = 'ready' WHERE client_id = ${id}`
  return NextResponse.json({ ok: true })
}
