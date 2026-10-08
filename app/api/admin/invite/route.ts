import { createAdminClient } from '@/lib/supabase/server'
import { requireAdmin } from '@/lib/auth/admin'
import { NextResponse } from 'next/server'

// POST /api/admin/invite — Reenviar magic link
export async function POST(req: Request) {
  const denied = await requireAdmin()
  if (denied) return denied

  const { email } = await req.json()
  const supabase = createAdminClient()

  const { error } = await supabase.auth.admin.inviteUserByEmail(email, {
    redirectTo: `${process.env.NEXT_PUBLIC_APP_URL ?? ''}/auth/callback`,
  })
  if (error) return NextResponse.json({ error: error.message }, { status: 400 })
  return NextResponse.json({ ok: true })
}
