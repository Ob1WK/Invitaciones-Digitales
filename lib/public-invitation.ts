import { cache } from 'react'
import { unstable_cache } from 'next/cache'
import { db } from './db'
import type { GuestPass, InvitationData } from './invitation'
import { GUEST_ID, invitedCountSupported } from './guests'
import { RESERVED_SLUGS, SLUG_PATTERN } from './slug'
import { invitationTag } from './invitation-cache'

const loadInvitation = (slug: string) => unstable_cache(async () => {
  const [event] = await db<InvitationData[]>`
    SELECT e.slug, e.event_name, e.event_date::text, e.venue, e.template_id, e.primary_color, e.secondary_color, e.content, a.plan_id
    FROM events e JOIN accounts a ON a.id = e.client_id
    WHERE e.slug = ${slug} AND e.is_active = true AND a.is_active = true AND a.payment_status = 'approved'
  `
  return event ?? null
}, ['invitation', slug], { tags: [invitationTag(slug)], revalidate: 3600 })()

// Consulta compartida entre los metadatos, la imagen para compartir y la página de la invitación pública.
// Cacheada por dirección (se invalida al guardar); cache() evita repetirla dentro de la misma petición.
export const getInvitation = cache(async (slug: string) => {
  if (slug.length > 100 || !SLUG_PATTERN.test(slug) || RESERVED_SLUGS.has(slug)) return null
  return loadInvitation(slug)
})

type Row = { id: string; name: string; rsvp_status: GuestPass['status']; party_size: number; invited_count: number | null }
const toPass = (row: Row | undefined): GuestPass | null =>
  row ? { id: row.id, name: row.name, invited: row.invited_count, status: row.rsvp_status, party: row.party_size } : null

// Invitado del enlace personal. Se identifica por su id completo (enlaces viejos) o por los 10 caracteres del código corto.
// Solo revela su nombre y cuántas personas incluye su invitación.
export async function getGuestPass(slug: string, ref: { id?: string; code?: string }): Promise<GuestPass | null> {
  const id = ref.id && GUEST_ID.test(ref.id) ? ref.id : null
  const code = ref.code && /^[0-9a-f]{10}$/i.test(ref.code) ? ref.code.toLowerCase() : null
  if (!id && !code) return null
  try {
    const withCount = await invitedCountSupported()
    const count = withCount ? db`g.invited_count` : db`NULL::integer AS invited_count`
    const [row] = id
      ? await db<Row[]>`SELECT g.id, g.name, g.rsvp_status, g.party_size, ${count} FROM guests g JOIN events e ON e.id = g.event_id WHERE g.id = ${id} AND e.slug = ${slug}`
      : await db<Row[]>`SELECT g.id, g.name, g.rsvp_status, g.party_size, ${count} FROM guests g JOIN events e ON e.id = g.event_id
          WHERE e.slug = ${slug} AND replace(g.id::text, '-', '') LIKE ${code + '%'} ORDER BY g.created_at LIMIT 1`
    return toPass(row)
  } catch (error) {
    console.error('No se pudo leer la invitación personal', error)
    return null
  }
}

// Marca que el invitado abrió su enlace personal. Se ignoran los rastreadores de vistas previas (WhatsApp, redes, buscadores).
const PREVIEW_BOTS = /bot|crawler|spider|preview|facebookexternalhit|whatsapp|telegram|slack|discord|twitter|linkedin|embedly|skype|google-?read|curl|wget|headless/i
export async function recordGuestView(guestId: string, userAgent: string | null) {
  if (!userAgent || PREVIEW_BOTS.test(userAgent)) return
  try {
    await db`UPDATE guests SET first_viewed_at = COALESCE(first_viewed_at, now()), last_viewed_at = now(), view_count = view_count + 1 WHERE id = ${guestId}`
  } catch (error) {
    // Falta aplicar database/004-crecimiento.sql: la invitación se muestra igual.
    console.error('No se pudo registrar la vista', error)
  }
}
