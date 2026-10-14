import { db } from './db'

let supported = false
let checkedAt = 0

// La columna invited_count llega con database/003-guest-invitations.sql. Mientras no esté aplicada,
// el sitio sigue funcionando con invitaciones abiertas (sin cantidad por invitado).
export async function invitedCountSupported() {
  if (supported) return true
  // Mientras falta la actualización, se vuelve a consultar como mucho una vez por minuto (no en cada visita).
  if (Date.now() - checkedAt < 60_000) return false
  checkedAt = Date.now()
  try {
    const rows = await db`SELECT 1 FROM information_schema.columns WHERE table_name = 'guests' AND column_name = 'invited_count' LIMIT 1`
    supported = rows.length > 0
  } catch { supported = false }
  return supported
}

export const GUEST_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

// Cantidad de personas de la invitación: entero entre 1 y 20, o null si no se indica.
export function cleanInvitedCount(value: unknown) {
  if (value === null || value === undefined || value === '') return null
  const number = Number(value)
  return Number.isInteger(number) && number >= 1 && number <= 20 ? number : null
}
