export type Session = {
  userId: string
  email: string
  role: 'admin' | 'client'
  // Solo en el sandbox: el administrador que está probando como cliente y al que se vuelve.
  adminId?: string
  exp: number
  iat?: number
}

export const SESSION_COOKIE = 'inv_session'

function bytesToBase64Url(bytes: Uint8Array) {
  let binary = ''
  for (const byte of bytes) binary += String.fromCharCode(byte)
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

function base64UrlToBytes(value: string) {
  const base64 = value.replace(/-/g, '+').replace(/_/g, '/')
  const binary = atob(base64.padEnd(Math.ceil(base64.length / 4) * 4, '='))
  return Uint8Array.from(binary, char => char.charCodeAt(0))
}

function getSecret() {
  const secret = process.env.SESSION_SECRET
  if (!secret || secret.length < 32) throw new Error('SESSION_SECRET debe tener al menos 32 caracteres')
  return secret
}

async function getKey() {
  return crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(getSecret()),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign', 'verify'],
  )
}

export async function createSessionToken(session: Session) {
  const payload = bytesToBase64Url(new TextEncoder().encode(JSON.stringify(session)))
  const signature = await crypto.subtle.sign('HMAC', await getKey(), new TextEncoder().encode(payload))
  return `${payload}.${bytesToBase64Url(new Uint8Array(signature))}`
}

export async function verifySessionToken(token?: string): Promise<Session | null> {
  if (!token) return null
  const parts = token.split('.')
  if (parts.length !== 2) return null
  const [payload, signature] = parts
  if (!payload || !signature) return null

  try {
    const valid = await crypto.subtle.verify(
      'HMAC',
      await getKey(),
      base64UrlToBytes(signature),
      new TextEncoder().encode(payload),
    )
    if (!valid) return null

    const session = JSON.parse(new TextDecoder().decode(base64UrlToBytes(payload))) as Session
    if (!session.userId || !session.email || !['admin', 'client'].includes(session.role)) return null
    if (!Number.isFinite(session.exp) || session.exp <= Date.now()) return null
    return session
  } catch {
    return null
  }
}
