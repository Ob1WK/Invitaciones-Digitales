import { GALLERY_MAX, GALLERY_STYLES, HERO_BG_MODES, HERO_BG_POSITIONS, HERO_BG_VEILS, OPENINGS, THEMES, httpUrl } from './catalog'
export const FIELDS = [
  ['headline', 'Título de la celebración', 'text'],
  ['message', 'Mensaje de bienvenida', 'textarea'],
  ['time', 'Hora de comienzo', 'time'],
  ['map_url', 'Enlace de Google Maps', 'url'],
  ['itinerary', 'Itinerario (un momento por línea)', 'textarea'],
  ['dress_code', 'Código de vestimenta', 'textarea'],
  ['whatsapp', 'WhatsApp para confirmaciones (código de país y número)', 'tel'],
  ['deadline', 'Fecha límite de confirmación', 'date'],
  ['bank_holder', 'Titular de tu mesa de regalos', 'text'],
  ['bank_alias', 'Alias para regalos por transferencia', 'text'],
  ['bank_cbu', 'CBU / CVU para regalos', 'text'],
  ['bank_name', 'Banco para regalos', 'text'],
  ['photo_url', 'URL de foto de portada', 'url'],
  ['opening_photo_url', 'Foto de la apertura Polaroid', 'url'],
  ['hero_bg_url', 'Foto de fondo de la portada', 'url'],
  ['hero_bg_mode', 'Estilo del fondo de la portada', 'text'],
  ['hero_bg_veil', 'Velo del fondo de la portada', 'text'],
  ['hero_bg_pos', 'Encuadre del fondo de la portada', 'text'],
  ['music_url', 'URL de la música (MP3 o M4A)', 'url'],
  ['album_url', 'Enlace al álbum compartido', 'url'],
  ['album_message', 'Indicaciones para subir fotos', 'textarea'],
  ['gallery', 'Fotos de la galería', 'textarea'],
  ['gallery_style', 'Estilo de la galería', 'text'],
  ['gallery_title', 'Título de la galería', 'text'],
] as const
// Invitado cargado por el anfitrión que abre su enlace personal (?i=<id>).
export type GuestPass = { id: string; name: string; invited: number | null; status: 'pending' | 'confirmed' | 'declined'; party: number }
export type InvitationData = {
  slug: string; event_name: string; event_date: string | null; venue: string | null
  template_id: string | null; primary_color: string | null; secondary_color: string | null
  content: Record<string, string>; plan_id: string
}
export function parseInvitation(body: Record<string, unknown>) {
  if (typeof body.event_name !== 'string' || body.event_name.trim().length < 2 || body.event_name.length > 160) throw new Error('Completá el nombre del evento.')
  if (!THEMES.some(t => t.id === body.template_id)) throw new Error('Elegí un tema válido.')
  if (typeof body.event_date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(body.event_date) || Number.isNaN(Date.parse(body.event_date)) || new Date(body.event_date).toISOString().slice(0,10) !== body.event_date) throw new Error('Indicá una fecha válida.')
  const content: Record<string, string> = {}
  for (const [key,label] of FIELDS) {
    const value = body.content && typeof body.content === 'object' ? (body.content as Record<string,unknown>)[key] : ''
    if (value !== undefined && typeof value !== 'string') throw new Error('Revisá ' + label)
    content[key] = ((value as string) || '').trim()
    if (content[key].length > 2000) throw new Error(label + ': máximo 2000 caracteres.')
    if (key.endsWith('_url') && content[key] && !httpUrl(content[key])) throw new Error(label + ': usá un enlace http o https.')
  }
  // Galería: una dirección por línea (fotos subidas o enlaces), con un máximo y un estilo válido.
  const photos = content.gallery ? content.gallery.split('\n').map(line => line.trim()).filter(Boolean) : []
  if (photos.length > GALLERY_MAX) throw new Error('La galería admite hasta ' + GALLERY_MAX + ' fotos.')
  if (photos.some(photo => !httpUrl(photo))) throw new Error('Una foto de la galería tiene una dirección inválida.')
  content.gallery = photos.join('\n')
  if (content.gallery_style && !GALLERY_STYLES.some(item => item.id === content.gallery_style)) throw new Error('Elegí un estilo de galería válido.')
  if (content.gallery_title.length > 80) throw new Error('El título de la galería admite hasta 80 caracteres.')
  // Fondo de la portada: cada opción tiene que ser una de las conocidas (vacío = la predeterminada).
  for (const [key, options] of [['hero_bg_mode', HERO_BG_MODES], ['hero_bg_veil', HERO_BG_VEILS], ['hero_bg_pos', HERO_BG_POSITIONS]] as const) {
    if (content[key] && !options.some(item => item.id === content[key])) throw new Error('Revisá las opciones del fondo de la portada.')
  }
  const opening = body.content && typeof body.content === 'object' ? (body.content as Record<string,unknown>).opening_style : undefined
  if (opening !== undefined && (typeof opening !== 'string' || !OPENINGS.some(item => item.id === opening))) throw new Error('Elegí una apertura válida.')
  content.opening_style = typeof opening === 'string' ? opening : 'envelope'
  if (content.whatsapp && !/^\+?\d{8,15}$/.test(content.whatsapp)) throw new Error('WhatsApp: usá solo código de país y número.')
  if (content.time && !/^([01]\d|2[0-3]):[0-5]\d$/.test(content.time)) throw new Error('Hora inválida.')
  for (const key of ['primary_color','secondary_color']) if (typeof body[key] !== 'string' || !/^#[0-9a-f]{6}$/i.test(body[key] as string)) throw new Error('Elegí colores válidos.')
  if (typeof body.venue !== 'string' || body.venue.length > 300) throw new Error('Lugar inválido.')
  const capacity = body.max_capacity === '' || body.max_capacity === null ? null : Number(body.max_capacity)
  if (capacity !== null && (!Number.isInteger(capacity) || capacity < 1 || capacity > 100000)) throw new Error('Capacidad inválida.')
  return { event_name: body.event_name.trim(), event_date: body.event_date, venue: body.venue.trim(), template_id: body.template_id as string, primary_color: body.primary_color as string, secondary_color: body.secondary_color as string, max_capacity: capacity, content }
}
