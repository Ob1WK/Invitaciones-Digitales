import { after } from 'next/server'
import { db } from '@/lib/db'
import { startSession } from '@/lib/auth/session'
import { allow, clientIp, TOO_MANY } from '@/lib/rate-limit'
import { createToken, tokenLink } from '@/lib/auth/tokens'
import { emails } from '@/lib/email'
import { passwordProblem } from '@/lib/password'
import { notifyAdmin } from '@/lib/notify'
import { heardLabel, originLabel, parseOrigin } from '@/lib/origin'

export async function POST(req: Request) {
  const body = await req.json().catch(() => null)
  const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : ''
  const name = typeof body?.name === 'string' ? body.name.trim() : ''
  const password = typeof body?.password === 'string' ? body.password : ''
  if (body?.terms !== true) return Response.json({ error: 'Para crear la cuenta tenés que aceptar los términos y la política de privacidad.' }, { status: 400 })
  // Campo trampa: un formulario real no lo completa.
  if (typeof body?.website === 'string' && body.website) return Response.json({ ok: true }, { status: 201 })
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254 || name.length < 2 || name.length > 120 || password.length < 8 || Buffer.byteLength(password) > 72) {
    return Response.json({ error: 'Completá tus datos. Usá una contraseña de al menos 8 caracteres (máximo 72 bytes).' }, { status: 400 })
  }
  const origin = parseOrigin(body?.origin, body?.heard)
  const weak = passwordProblem(password, { email, name })
  if (weak) return Response.json({ error: weak }, { status: 400 })
  try {
    if (!await allow(`register-ip:${clientIp(req)}`, 6, 3600)) return Response.json(TOO_MANY, { status: 429 })
    const [account] = await db<{ id: string }[]>`
      INSERT INTO accounts(email, full_name, password_hash, role, terms_accepted_at,
        signup_source, signup_medium, signup_campaign, signup_referrer, signup_landing, signup_heard)
      VALUES (${email}, ${name}, crypt(${password}, gen_salt('bf',12)), 'client', now(),
        ${origin.source}, ${origin.medium}, ${origin.campaign}, ${origin.referrer}, ${origin.landing}, ${origin.heard}) RETURNING id
    `
    await startSession({ userId: account.id, email, role: 'client' })
    // El correo de verificación no demora la respuesta ni depende del proveedor.
    after(async () => {
      try { await emails.verify(email, name, tokenLink('/api/auth/verify', await createToken(account.id, 'verify'))) }
      catch (error) { console.error('No se pudo enviar la verificación', error) }
    })
    // Aviso al administrador de cada cliente nuevo: email y notificación push.
    const adminEmail = process.env.ADMIN_EMAIL
    after(async () => {
      try {
        if (adminEmail) await emails.newClient(adminEmail, name, email)
        const from = originLabel({ signup_source: origin.source, signup_campaign: origin.campaign, signup_referrer: origin.referrer }) ?? heardLabel(origin.heard)
        await notifyAdmin({ title: 'Cliente nuevo', message: `${name} creó una cuenta.${from ? ` Llegó por: ${from}.` : ''}`, path: `/admin/clientes/${account.id}`, tags: ['tada'] })
      } catch (error) { console.error('No se pudo avisar el cliente nuevo', error) }
    })
    return Response.json({ ok: true }, { status: 201 })
  } catch (error) {
    if ((error as { code?: string }).code === '23505') return Response.json({ error: 'Ese email ya tiene una cuenta. Ingresá desde Acceder.' }, { status: 409 })
    return Response.json({ error: 'No pudimos crear la cuenta. Intentá nuevamente.' }, { status: 503 })
  }
}
