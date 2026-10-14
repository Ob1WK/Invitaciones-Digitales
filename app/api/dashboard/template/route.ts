import { NextResponse } from 'next/server'
import { requireClient } from '@/lib/auth/client'
import { db } from '@/lib/db'
import { refreshInvitation } from '@/lib/invitation-cache'

export async function POST(req: Request) {
  const auth = await requireClient()
  if (auth.response) return auth.response
  const body = await req.json().catch(() => null)
  if (typeof body?.template_id !== 'string' || !/^#[0-9a-f]{6}$/i.test(body?.primary_color) || !/^#[0-9a-f]{6}$/i.test(body?.secondary_color)) {
    return NextResponse.json({ error: 'Faltan datos válidos.' }, { status: 400 })
  }
  const rows = await db<{ slug: string }[]>`
    UPDATE events SET template_id = ${body.template_id}, primary_color = ${body.primary_color},
      secondary_color = ${body.secondary_color}, template_status = 'pending'
    WHERE client_id = ${auth.session.userId} RETURNING slug
  `
  refreshInvitation(...rows.map(row => row.slug))
  return NextResponse.json({ ok: true })
}
