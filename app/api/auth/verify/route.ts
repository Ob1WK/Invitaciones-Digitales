import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { consumeToken } from '@/lib/auth/tokens'

// Enlace del correo de verificación: marca el email y vuelve al panel.
export async function GET(req: Request) {
  const token = new URL(req.url).searchParams.get('token') ?? ''
  const accountId = await consumeToken(token, 'verify')
  if (accountId) await db`UPDATE accounts SET email_verified_at = COALESCE(email_verified_at, now()) WHERE id = ${accountId}`
  return NextResponse.redirect(new URL(accountId ? '/dashboard?verificado=1' : '/dashboard?verificado=0', req.url), 303)
}
