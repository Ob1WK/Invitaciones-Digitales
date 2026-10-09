import { db } from '@/lib/db'
import { startSession } from '@/lib/auth/session'
import { allowAuth } from '@/lib/auth/throttle'

export async function POST(req: Request) {
  const body = await req.json().catch(() => null)
  const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : ''
  const name = typeof body?.name === 'string' ? body.name.trim() : ''
  const password = typeof body?.password === 'string' ? body.password : ''
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254 || name.length < 2 || name.length > 120 || password.length < 8 || Buffer.byteLength(password) > 72) {
    return Response.json({ error: 'Completá tus datos. Usá una contraseña de al menos 8 caracteres (máximo 72 bytes).' }, { status: 400 })
  }
  try {
    if (!await allowAuth(email)) return Response.json({ error: 'Demasiados intentos. Esperá 15 minutos.' }, { status: 429 })
    const [account] = await db<{ id: string }[]>`
      INSERT INTO accounts(email, full_name, password_hash, role)
      VALUES (${email}, ${name}, crypt(${password}, gen_salt('bf',12)), 'client') RETURNING id
    `
    await startSession({ userId: account.id, email, role: 'client' })
    return Response.json({ ok: true }, { status: 201 })
  } catch (error) {
    if ((error as { code?: string }).code === '23505') return Response.json({ error: 'Ese email ya tiene una cuenta. Ingresá desde Acceder.' }, { status: 409 })
    return Response.json({ error: 'No pudimos crear la cuenta. Intentá nuevamente.' }, { status: 503 })
  }
}
