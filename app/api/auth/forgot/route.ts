import { after } from 'next/server'
import { db } from '@/lib/db'
import { allow, clientIp, TOO_MANY } from '@/lib/rate-limit'
import { createToken, tokenLink } from '@/lib/auth/tokens'
import { emails } from '@/lib/email'

// Responde siempre lo mismo exista o no la cuenta, para no revelar quién está registrado.
export async function POST(req: Request) {
  const body = await req.json().catch(() => null)
  const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : ''
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) return Response.json({ error: 'Ingresá un email válido.' }, { status: 400 })
  if (!await allow(`forgot-ip:${clientIp(req)}`, 8, 3600) || !await allow(`forgot-email:${email}`, 3, 3600)) return Response.json(TOO_MANY, { status: 429 })
  after(async () => {
    try {
      const [account] = await db<{ id: string }[]>`SELECT id FROM accounts WHERE lower(email) = ${email} AND is_active = true LIMIT 1`
      if (account) await emails.reset(email, tokenLink('/restablecer', await createToken(account.id, 'reset')))
    } catch (error) { console.error('No se pudo iniciar la recuperación', error) }
  })
  return Response.json({ ok: true })
}
