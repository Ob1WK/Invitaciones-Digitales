export const PLANS = [
  { id: 'whatsapp', name: 'Esencial', detail: 'Invitación + confirmación por WhatsApp' },
  { id: 'panel', name: 'Organizada', detail: 'Invitación + confirmaciones en tu panel' },
  { id: 'full', name: 'Completa', detail: 'Invitación + confirmaciones en tu panel + lista de regalos' },
] as const
export const THEMES = [
  { id: 'romantico', name: 'Romántico', color: '#985b67', background: '#fff4f4', ink: '#442b34', symbol: '❀' },
  { id: 'moderno', name: 'Moderno', color: '#d6b978', background: '#171b24', ink: '#ffffff', symbol: '◆' },
  { id: 'boho', name: 'Boho', color: '#647648', background: '#f4efe2', ink: '#363d2c', symbol: '❧' },
  { id: 'artdeco', name: 'Art Deco', color: '#dcc16b', background: '#20231f', ink: '#fff5d6', symbol: '✦' },
  { id: 'editorial', name: 'Editorial', color: '#292929', background: '#faf9f6', ink: '#181818', symbol: '—' },
  { id: 'acuarela', name: 'Acuarela', color: '#8d629d', background: '#f6effb', ink: '#403548', symbol: '✿' },
] as const
export type PlanId = typeof PLANS[number]['id']
export function money(value: number | string) {
  return new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS' }).format(Number(value))
}
export function hasFeature(plan: string | null, feature: 'invitation' | 'guests' | 'gifts') {
  if (feature === 'gifts') return plan === 'full'
  if (feature === 'guests') return plan === 'panel' || plan === 'full'
  return PLANS.some(item => item.id === plan)
}
export function httpUrl(value: unknown) {
  if (typeof value !== 'string' || !value.trim()) return ''
  try { const url = new URL(value); return ['https:', 'http:'].includes(url.protocol) ? url.href : '' } catch { return '' }
}
