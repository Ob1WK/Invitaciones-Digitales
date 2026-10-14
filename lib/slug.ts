// Direcciones públicas: la invitación vive en /<dirección> y el enlace de cada invitado en /<dirección>/<código>.
// Sin dependencias de servidor: se usa también en el navegador (editor y lista de invitados).

export const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
export const SLUG_MIN = 3
export const SLUG_MAX = 60

// Nombres que ya son páginas o carpetas del sitio, o que se reservan para el futuro.
export const RESERVED_SLUGS = new Set([
  'admin', 'api', 'app', 'ayuda', 'blog', 'contacto', 'dashboard', 'ejemplo', 'evento', 'eventos', 'icons', 'index', 'inicio',
  'inv', 'invitacion', 'invitaciones', 'login', 'logout', 'olvide', 'restablecer', 'verificar', 'panel', 'planes', 'precios', 'privacidad', 'registro', 'robots',
  'scripts', 'sitemap', 'soporte', 'static', 'templates', 'temas', 'terminos', 'test', 'www',
])

const stripAccents = (value: string) => value.normalize('NFD').replace(/[̀-ͯ]/g, '')

// Para mostrar el resultado mientras la persona escribe: permite el guion final, que se limpia al guardar.
export function typingSlug(value: string) {
  return stripAccents(value.toLowerCase()).replace(/[^a-z0-9]+/g, '-').replace(/^-+/, '').slice(0, SLUG_MAX)
}

export function slugify(value: string, max = SLUG_MAX) {
  return typingSlug(value).slice(0, max).replace(/-+$/, '')
}

// Devuelve el motivo por el que una dirección nueva no sirve, o null si es válida.
export function slugError(slug: string) {
  if (slug.length < SLUG_MIN) return `Usá al menos ${SLUG_MIN} caracteres.`
  if (slug.length > SLUG_MAX) return `Usá ${SLUG_MAX} caracteres como máximo.`
  if (!SLUG_PATTERN.test(slug)) return 'Solo minúsculas, números y guiones, sin guiones al principio, al final ni repetidos.'
  if (RESERVED_SLUGS.has(slug)) return 'Esa dirección está reservada. Elegí otra.'
  return null
}

// Código corto y legible del invitado: "nazarena-y-gabriel-d51f6057ab".
export function guestCode(guest: { id: string; name: string }) {
  const name = slugify(guest.name, 40) || 'invitado'
  return `${name}-${guest.id.replace(/-/g, '').slice(0, 10).toLowerCase()}`
}

// Extrae los 10 caracteres hexadecimales finales de un código de invitado.
export function parseGuestCode(segment: string) {
  const match = segment.toLowerCase().match(/(?:^|-)([0-9a-f]{10})$/)
  return match ? match[1] : null
}
