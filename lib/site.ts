import { THEMES } from './catalog'

export const SITE_NAME = 'Invitaciones Digitales'
export const SITE_TITLE = 'Invitaciones digitales para casamientos, 15 años y eventos'
export const SITE_DESCRIPTION = 'Creá tu invitación digital con diseño propio, apertura animada, confirmación de asistencia por WhatsApp o desde un panel y lista de regalos online. Para casamientos, 15 años, cumpleaños y más.'
export const SITE_KEYWORDS = [
  'invitaciones digitales', 'invitación digital', 'invitaciones digitales para casamiento', 'invitaciones digitales 15 años',
  'invitaciones digitales cumpleaños', 'invitaciones digitales con confirmación de asistencia', 'invitaciones online',
  'invitaciones por WhatsApp', 'lista de regalos online', 'invitaciones digitales Argentina', 'tarjetas de invitación digitales',
]

// Última modificación del contenido público; se actualiza a mano cuando cambia la landing.
export const CONTENT_UPDATED = '2026-10-13'

export function siteUrl() {
  const raw = process.env.NEXT_PUBLIC_APP_URL?.trim()
  try { return new URL(raw || 'http://localhost:3000').origin } catch { return 'http://localhost:3000' }
}
export const absoluteUrl = (path = '/') => new URL(path, siteUrl()).href
// Dominio que se muestra en el pie de cada invitación (en desarrollo, el de producción).
export function siteHost() {
  const host = new URL(siteUrl()).hostname.replace(/^www\./, '')
  return host === 'localhost' ? 'invitaciones-digitales.com.ar' : host
}

export const THEME_SEO: Record<string, { title: string; description: string }> = {
  romantico: { title: 'Invitación digital romántica', description: 'Invitación digital de estilo romántico: flores suaves, tipografía manuscrita y movimiento delicado. Ideal para casamientos y compromisos.' },
  moderno: { title: 'Invitación digital moderna', description: 'Invitación digital moderna: tipografía grande, contraste y líneas precisas. Ideal para cumpleaños, eventos y parejas que buscan algo distinto.' },
  boho: { title: 'Invitación digital boho', description: 'Invitación digital boho: tonos tierra, arcos y follaje. Ideal para casamientos al aire libre, bautismos y celebraciones íntimas.' },
  artdeco: { title: 'Invitación digital Art Deco', description: 'Invitación digital Art Deco: negro profundo, detalles dorados y geometría. Ideal para casamientos de gala y 15 años elegantes.' },
  editorial: { title: 'Invitación digital editorial', description: 'Invitación digital estilo revista: tipografía clásica, mucho aire y orden. Ideal para eventos sofisticados y casamientos minimalistas.' },
  acuarela: { title: 'Invitación digital acuarela', description: 'Invitación digital con manchas de acuarela y transiciones fluidas. Ideal para 15 años, baby showers y cumpleaños.' },
}

export function themeSeo(id: string) {
  const theme = THEMES.find(item => item.id === id)
  const seo = THEME_SEO[id]
  return theme && seo ? { ...seo, name: theme.name } : null
}

// Serializa datos estructurados evitando que un "<" cierre el script.
export const jsonLd = (data: unknown) => JSON.stringify(data).replace(/</g, '\u003c')

// Canonical + Open Graph + Twitter de una página, para que no hereden el título de la home al compartirse.
export function pageSeo({ title, description, path }: { title: string; description: string; path: string }) {
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: { type: 'website' as const, url: path, title, description },
    twitter: { card: 'summary_large_image' as const, title, description },
  }
}

// Enlace a un chat de WhatsApp con el negocio y un mensaje inicial. El número se guarda solo con dígitos.
export const whatsappLink = (number: string, text: string) => `https://wa.me/${number}?text=${encodeURIComponent(text)}`

// Datos de contacto y titular que se muestran en los términos y la política de privacidad.
export const CONTACT_EMAIL = process.env.NEXT_PUBLIC_CONTACT_EMAIL?.trim() || 'info@invitaciones-digitales.com.ar'
// Opcional: nombre completo, CUIT y domicilio del titular (la Ley 25.326 pide identificar al responsable de la base).
export const LEGAL_ENTITY = process.env.NEXT_PUBLIC_LEGAL_ENTITY?.trim() || ''
export const LEGAL_UPDATED = '14 de octubre de 2026'
