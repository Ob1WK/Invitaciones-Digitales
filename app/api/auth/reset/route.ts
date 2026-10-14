import { db } from '@/lib/db'
import { startSession } from '@/lib/auth/session'
import { allow, clientIp, TOO_MANY } from '@/lib/rate-limit'
import { consumeToken } from '@/lib/auth/tokens'
import { passwordProblem } from '@/lib/password'

export async function POST(req: Request) {
  const body = await req.json().catch(() => null)
  const token = typeof body?.token === 'string' ? body.token : ''
  const password = typeof body?.password === 'string' ? body.password : ''
  if (password.length < 8 || Buffer.byteLength(password) > 72) return Response.json({ error: 'Usá una contraseña de al menos 8 caracteres (máximo 72 bytes).' }, { status: 400 })
  const weak = passwordProblem(password)
  if (weak) return Response.json({ error: weak }, { status: 400 })
  if (!await allow(`reset-ip:${clientIp(req)}`, 15, 3600)) return Response.json(TOO_MANY, { status: 429 })
  const accountId = await consumeToken(token, 'reset')
  if (!accountId) return Response.json({ error: 'El enlace venció o ya se usó. Pedí uno nuevo.' }, { status: 400 })
  // Recuperar la contraseña por correo también demuestra que el email es de la persona.
  const changedAt = Date.now()
  const [account] = await db<{ id: string; email: string; role: 'admin' | 'client' }[]>`
    UPDATE accounts SET password_hash = crypt(${password}, gen_salt('bf',12)), password_changed_at = to_timestamp(${changedAt / 1000}),
      email_verified_at = COALESCE(email_verified_at, now())
    WHERE id = ${accountId} AND is_active = true RETURNING id, email, role`
  if (!account) return Response.json({ error: 'No pudimos actualizar la cuenta.' }, { status: 400 })
  await startSession({ userId: account.id, email: account.email, role: account.role })
  return Response.json({ ok: true, destination: account.role === 'admin' ? '/admin' : '/dashboard' })
}
