// Origen de cada cuenta: de qué campaña, sitio o recomendación llegó la persona antes de registrarse.

export const ORIGIN_STORAGE_KEY = 'inv-origen'
// Una visita vieja ya no explica un registro de hoy.
export const ORIGIN_MAX_AGE_DAYS = 60

export type SignupOrigin = { source?: string; medium?: string; campaign?: string; referrer?: string; landing?: string; at?: number }

// Respuestas de "¿Cómo nos conociste?" en el registro.
export const HEARD_FROM = [
  { id: 'instagram', label: 'Instagram' },
  { id: 'tiktok', label: 'TikTok' },
  { id: 'facebook', label: 'Facebook' },
  { id: 'google', label: 'Google' },
  { id: 'invitacion', label: 'Recibí una invitación hecha acá' },
  { id: 'proveedor', label: 'Me lo recomendó un salón u organizador' },
  { id: 'recomendacion', label: 'Me lo recomendó alguien conocido' },
  { id: 'otro', label: 'Otro' },
] as const

export const heardLabel = (id: string | null | undefined) => HEARD_FROM.find(item => item.id === id)?.label ?? null

// Texto libre que llega del navegador: sin caracteres de control y con largo acotado.
const clean = (value: unknown, max: number) => typeof value === 'string' ? value.replace(/[\u0000-\u001f\u007f]/g, '').trim().slice(0, max) || null : null

export function parseOrigin(origin: unknown, heard: unknown) {
  const raw = origin && typeof origin === 'object' ? origin as Record<string, unknown> : {}
  const landing = clean(raw.landing, 200)
  return {
    source: clean(raw.source, 80)?.toLowerCase() ?? null,
    medium: clean(raw.medium, 80)?.toLowerCase() ?? null,
    campaign: clean(raw.campaign, 120),
    // Solo el dominio del sitio externo, nunca la dirección completa.
    referrer: clean(raw.referrer, 120)?.toLowerCase() ?? null,
    landing: landing?.startsWith('/') ? landing : null,
    heard: HEARD_FROM.some(item => item.id === heard) ? heard as string : null,
  }
}

// Cómo se muestra el origen en la administración.
export function originLabel(account: { signup_source: string | null; signup_campaign?: string | null; signup_referrer: string | null }) {
  if (account.signup_source) return account.signup_campaign ? `${account.signup_source} · ${account.signup_campaign}` : account.signup_source
  if (account.signup_referrer) return account.signup_referrer
  return null
}
