import { after } from 'next/server'
import { getSession } from '@/lib/auth/session'
import { db } from '@/lib/db'
import { allow, TOO_MANY } from '@/lib/rate-limit'
import { createToken, tokenLink } from '@/lib/auth/tokens'
import { emails } from '@/lib/email'

export async function POST() {
  const session = await getSession()
  if (!session) return Response.json({ error: 'No autenticado' }, { status: 401 })
  if (session.email_verified_at) return Response.json({ ok: true })
  if (!await allow(`resend:${session.userId}`, 3, 3600)) return Response.json(TOO_MANY, { status: 429 })
  const [account] = await db<{ full_name: string | null }[]>`SELECT full_name FROM accounts WHERE id = ${session.userId}`
  after(async () => {
    try { await emails.verify(session.email, account?.full_name ?? '', tokenLink('/api/auth/verify', await createToken(session.userId, 'verify'))) }
    catch (error) { console.error('No se pudo reenviar la verificación', error) }
  })
  return Response.json({ ok: true })
}
