import { MEDIA_URL } from './media'
export const PLANS = [
  { id: 'whatsapp', name: 'Esencial', detail: 'Invitación + confirmación por WhatsApp', eyebrow: 'Para compartir fácil', description: 'Tu invitación completa con confirmación directa por WhatsApp.', features: ['Diseño y apertura a elección', 'Editor de contenido', 'Confirmación por WhatsApp'] },
  { id: 'panel', name: 'Organizada', detail: 'Invitación + confirmaciones en tu panel', eyebrow: 'La favorita', description: 'Recibí y ordená las respuestas de tus invitados desde el panel.', features: ['Todo lo del plan Esencial', 'Confirmaciones en el panel', 'Gestión de invitados y Excel'], featured: true },
  { id: 'full', name: 'Completa', detail: 'Invitación + confirmaciones en tu panel + lista de regalos', eyebrow: 'Toda la experiencia', description: 'Sumá una lista de regalos reservable a la experiencia de tu evento.', features: ['Todo lo del plan Organizada', 'Lista de regalos', 'Reservas sin duplicados'] },
] as const
export const THEMES = [
  { id: 'romantico', name: 'Romántico', detail: 'Flores suaves, arcos y movimiento delicado', color: '#985b67', background: '#fff4f4', ink: '#442b34', symbol: '❀' },
  { id: 'moderno', name: 'Moderno', detail: 'Contraste, tipografía grande y líneas precisas', color: '#d6b978', background: '#171b24', ink: '#ffffff', symbol: '◆' },
  { id: 'boho', name: 'Boho', detail: 'Texturas cálidas, formas orgánicas y naturaleza', color: '#647648', background: '#f4efe2', ink: '#363d2c', symbol: '❧' },
  { id: 'artdeco', name: 'Art Deco', detail: 'Geometría, negro profundo y detalles dorados', color: '#dcc16b', background: '#20231f', ink: '#fff5d6', symbol: '✦' },
  { id: 'editorial', name: 'Editorial', detail: 'Diseño de revista, limpio y sofisticado', color: '#292929', background: '#faf9f6', ink: '#181818', symbol: '—' },
  { id: 'acuarela', name: 'Acuarela', detail: 'Manchas de color, aire y transiciones fluidas', color: '#8d629d', background: '#f6effb', ink: '#403548', symbol: '✿' },
] as const
export const OPENINGS = [
  { id: 'envelope', name: 'Sobre con lacre', detail: 'Se rompe el sello, se abre el sobre y sale la tarjeta', symbol: '✉' },
  { id: 'curtain', name: 'Telón de gala', detail: 'Cortinas de terciopelo se recogen y revelan la invitación', symbol: '◖◗' },
  { id: 'doors', name: 'Puertas de salón', detail: 'Puertas talladas se abren y entrás a la celebración', symbol: '◇' },
  { id: 'stars', name: 'Noche estrellada', detail: 'Un cielo con estrellas fugaces se vuelve luz', symbol: '✦' },
  { id: 'petals', name: 'Lluvia de pétalos', detail: 'Una flor se abre en una explosión de pétalos', symbol: '❀' },
  { id: 'polaroid', name: 'Foto instantánea', detail: 'Un flash revela tu foto como una polaroid', symbol: '◰' },
  { id: 'none', name: 'Sin apertura', detail: 'La invitación aparece directamente', symbol: '→' },
] as const
// Galería de fotos de la invitación: cómo se muestran las fotos que carga el cliente.
export const GALLERY_STYLES = [
  { id: 'carousel', name: 'Carrusel', detail: 'Se desliza de a una foto, con puntos de avance' },
  { id: 'mosaic', name: 'Mosaico', detail: 'Fotos de distintos tamaños que encajan entre sí' },
  { id: 'masonry', name: 'Columnas', detail: 'Dos columnas que respetan la forma de cada foto' },
  { id: 'polaroid', name: 'Polaroid', detail: 'Fotos instantáneas apenas inclinadas' },
  { id: 'grid', name: 'Cuadrícula', detail: 'Cuadrados parejos, simples y prolijos' },
] as const
export const GALLERY_MAX = 12
// Foto de fondo de la portada: cómo se mezcla con el diseño, cuánto la tapa el velo y qué parte de la foto queda a la vista.
export const HERO_BG_MODES = [
  { id: 'veil', name: 'Velo del tema', detail: 'La foto se funde con los colores del diseño: elegante y fácil de leer' },
  { id: 'full', name: 'Foto a pleno', detail: 'La foto se ve intensa y los textos pasan a blanco' },
] as const
export const HERO_BG_VEILS = [
  { id: 'soft', name: 'Suave', detail: 'Se nota más la foto' },
  { id: 'medium', name: 'Medio', detail: 'Equilibrado' },
  { id: 'strong', name: 'Fuerte', detail: 'Se lee mejor el texto' },
] as const
export const HERO_BG_POSITIONS = [
  { id: 'top', name: 'Arriba' },
  { id: 'center', name: 'Centro' },
  { id: 'bottom', name: 'Abajo' },
] as const
export type PlanId = typeof PLANS[number]['id']
export type OpeningId = typeof OPENINGS[number]['id']
export function money(value: number | string, whole = false) {
  return new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS', ...(whole ? { maximumFractionDigits: 0 } : {}) }).format(Number(value))
}
export function hasFeature(plan: string | null, feature: 'invitation' | 'guests' | 'gifts') {
  if (feature === 'gifts') return plan === 'full'
  if (feature === 'guests') return plan === 'panel' || plan === 'full'
  return PLANS.some(item => item.id === plan)
}
export function httpUrl(value: unknown) {
  if (typeof value !== 'string' || !value.trim()) return ''
  // Archivo subido desde el editor: se sirve desde el propio sitio.
  if (MEDIA_URL.test(value.trim())) return value.trim()
  try { const url = new URL(value); return ['https:', 'http:'].includes(url.protocol) ? url.href : '' } catch { return '' }
}
export const PAYMENT_STATUS: Record<string, { label: string; tone: string }> = {
  draft: { label: 'Sin pedido', tone: '' },
  pending: { label: 'Esperando pago', tone: 'amber' },
  reported: { label: 'Pago avisado', tone: 'gold' },
  approved: { label: 'Habilitada', tone: 'green' },
  suspended: { label: 'Suspendida', tone: 'red' },
}
export function paymentState(client: { payment_status: string; payment_reported_at: string | null }) {
  return PAYMENT_STATUS[client.payment_status === 'pending' && client.payment_reported_at ? 'reported' : client.payment_status] ?? PAYMENT_STATUS.draft
}
// Cómo se abonó una invitación habilitada.
export const PAYMENT_ORIGIN: Record<string, string> = { transfer: 'Pagó', gift: 'Regalo', coupon: 'Gratis con cupón' }
