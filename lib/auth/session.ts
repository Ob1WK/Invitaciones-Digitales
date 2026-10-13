import { cache } from 'react'
import { cookies } from 'next/headers'
import { db } from '@/lib/db'
import { createSessionToken, SESSION_COOKIE, verifySessionToken, type Session } from './session-token'

const SESSION_DURATION_MS = 7 * 24 * 60 * 60 * 1000

// cache(): el layout y la página comparten la misma consulta dentro de una petición.
export const getSession = cache(async function getSession() {
  const store = await cookies()
  const token = await verifySessionToken(store.get(SESSION_COOKIE)?.value)
  if (!token) return null
  const [account] = await db<Array<{ email: string; role: 'admin' | 'client'; plan_id: string | null; payment_status: string }>>`
    SELECT email, role, plan_id, payment_status FROM accounts WHERE id = ${token.userId} AND is_active = true
  `
  return account ? { ...token, ...account } : null
})

export async function startSession(user: Omit<Session, 'exp'>) {
  const exp = Date.now() + SESSION_DURATION_MS
  const token = await createSessionToken({ ...user, exp })
  const store = await cookies()
  store.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    expires: new Date(exp),
  })
}

export async function endSession() {
  const store = await cookies()
  store.set(SESSION_COOKIE, '', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    expires: new Date(0),
  })
}
