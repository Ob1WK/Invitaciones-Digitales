import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { startSession } from '@/lib/auth/session'
import { allow, clientIp, isLimited, rateLimit, resetLimit, TOO_MANY } from '@/lib/rate-limit'

type Account = { id: string; email: string; role: 'admin' | 'client' }

export async function POST(req: Request) {
  const body = await req.json().catch(() => null)
  const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : ''
  const password = typeof body?.password === 'string' ? body.password : ''

  if (!email || email.length > 254 || !password || Buffer.byteLength(password) > 72) {
    return NextResponse.json({ error: 'Completá email y contraseña.' }, { status: 400 })
  }

  // Dos frenos: por IP (todos los intentos) y por cuenta (solo los fallidos, así los ingresos correctos no la bloquean).
  const emailKey = `login-fail:${email}`
  const ipKey = `login-ip:${clientIp(req)}`
  try {
    if (!await allow(ipKey, 40, 900) || await isLimited(emailKey, 8)) return NextResponse.json(TOO_MANY, { status: 429 })
    const accounts = await db<Account[]>`
      SELECT id, email, role FROM accounts
      WHERE lower(email) = ${email}
        AND is_active = true
        AND password_hash = crypt(${password}, password_hash)
      LIMIT 1
    `
    const account = accounts[0]
    if (!account) {
      await rateLimit(emailKey, 8, 900)
      return NextResponse.json({ error: 'Email o contraseña incorrectos.' }, { status: 401 })
    }

    await resetLimit(emailKey)
    await startSession({ userId: account.id, email: account.email, role: account.role })
    return NextResponse.json({ ok: true, destination: account.role === 'admin' ? '/admin' : '/dashboard' })
  } catch (error) {
    console.error('Error de acceso:', error)
    return NextResponse.json(
      { error: 'No pudimos conectar con el servidor. Intentá nuevamente en unos minutos.' },
      { status: 503 },
    )
  }
}
