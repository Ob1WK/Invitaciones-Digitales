import { createHash, randomBytes } from 'node:crypto'
import { db } from '@/lib/db'
import { absoluteUrl } from '@/lib/site'

type Purpose = 'reset' | 'verify'

const TTL_MINUTES: Record<Purpose, number> = { reset: 60, verify: 60 * 24 * 3 }
const hash = (token: string) => createHash('sha256').update(token).digest('hex')

// Genera un enlace de un solo uso. Solo se guarda el hash; el valor en claro viaja únicamente por correo.
export async function createToken(accountId: string, purpose: Purpose) {
  const token = randomBytes(32).toString('base64url')
  await db`UPDATE auth_tokens SET used_at = now() WHERE account_id = ${accountId} AND purpose = ${purpose} AND used_at IS NULL`
  await db`INSERT INTO auth_tokens(token_hash, account_id, purpose, expires_at)
    VALUES (${hash(token)}, ${accountId}, ${purpose}, now() + make_interval(mins => ${TTL_MINUTES[purpose]}))`
  return token
}

// Consume el token si es válido y devuelve la cuenta; devuelve null si no existe, venció o ya se usó.
export async function consumeToken(token: string, purpose: Purpose) {
  if (!/^[A-Za-z0-9_-]{20,100}$/.test(token)) return null
  const [row] = await db<{ account_id: string }[]>`
    UPDATE auth_tokens SET used_at = now()
    WHERE token_hash = ${hash(token)} AND purpose = ${purpose} AND used_at IS NULL AND expires_at > now()
    RETURNING account_id`
  return row?.account_id ?? null
}

export const tokenLink = (path: string, token: string) => absoluteUrl(`${path}?token=${encodeURIComponent(token)}`)
export const tokenHash = hash
