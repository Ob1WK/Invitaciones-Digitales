import { db } from '@/lib/db'

// Límite de frecuencia sobre la tabla auth_throttle (clave, intentos, vencimiento): sirve para varias instancias sin servicios extra.

// IP del visitante detrás del proxy de la plataforma.
export function clientIp(req: Request) {
  const forwarded = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim()
  return forwarded || req.headers.get('x-real-ip') || 'desconocida'
}

// Registra un intento y devuelve false cuando se superó el máximo de la ventana.
export async function rateLimit(key: string, max: number, windowSeconds: number) {
  const [row] = await db<{ attempts: number }[]>`
    INSERT INTO auth_throttle(key, reset_at) VALUES (${key}, now() + make_interval(secs => ${windowSeconds}))
    ON CONFLICT (key) DO UPDATE SET
      attempts = CASE WHEN auth_throttle.reset_at < now() THEN 1 ELSE auth_throttle.attempts + 1 END,
      reset_at = CASE WHEN auth_throttle.reset_at < now() THEN now() + make_interval(secs => ${windowSeconds}) ELSE auth_throttle.reset_at END
    RETURNING attempts
  `
  return row.attempts <= max
}

// Consulta sin registrar un intento nuevo (para contar solo los fallos).
export async function isLimited(key: string, max: number) {
  const [row] = await db<{ attempts: number }[]>`SELECT attempts FROM auth_throttle WHERE key = ${key} AND reset_at > now()`
  return !!row && row.attempts >= max
}

export async function resetLimit(key: string) {
  await db`DELETE FROM auth_throttle WHERE key = ${key}`
}

// Si la base de límites falla no se bloquea el sitio: se deja pasar y se registra.
export async function allow(key: string, max: number, windowSeconds: number) {
  try { return await rateLimit(key, max, windowSeconds) }
  catch (error) { console.error('rate-limit', error); return true }
}

export const TOO_MANY = { error: 'Demasiados intentos. Esperá unos minutos y volvé a probar.' }
