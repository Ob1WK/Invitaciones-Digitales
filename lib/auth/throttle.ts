import { createHash } from 'node:crypto'
import { db } from '@/lib/db'

export async function allowAuth(email: string) {
  const key = createHash('sha256').update(email).digest('hex')
  const [row] = await db<{ attempts: number }[]>`
    INSERT INTO auth_throttle(key, reset_at) VALUES (${key}, now() + interval '15 minutes')
    ON CONFLICT (key) DO UPDATE SET
      attempts = CASE WHEN auth_throttle.reset_at < now() THEN 1 ELSE auth_throttle.attempts + 1 END,
      reset_at = CASE WHEN auth_throttle.reset_at < now() THEN now() + interval '15 minutes' ELSE auth_throttle.reset_at END
    RETURNING attempts
  `
  return row.attempts <= 12
}
