import type { Metadata } from 'next'
import { cache } from 'react'
import { notFound } from 'next/navigation'
import { db } from '@/lib/db'
import { httpUrl } from '@/lib/catalog'
import type { GuestPass, InvitationData } from '@/lib/invitation'
import { GUEST_ID, invitedCountSupported } from '@/lib/guests'
import Invitation from '../Invitation'

export const dynamic = 'force-dynamic'

// La consulta se comparte entre los metadatos y la página.
const getInvitation = cache(async (slug: string) => {
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) || slug.length > 100) return null
  const [event] = await db<InvitationData[]>`
    SELECT e.slug, e.event_name, e.event_date::text, e.venue, e.template_id, e.primary_color, e.secondary_color, e.content, a.plan_id
    FROM events e JOIN accounts a ON a.id = e.client_id
    WHERE e.slug = ${slug} AND e.is_active = true AND a.is_active = true AND a.payment_status = 'approved'
  `
  return event ?? null
})

// Enlace personal de un invitado: /inv/<slug>?i=<id del invitado>. Solo revela su nombre y cuántas personas incluye.
async function getGuestPass(slug: string, id: string | undefined): Promise<GuestPass | null> {
  if (!id || !GUEST_ID.test(id)) return null
  try {
    type Row = { id: string; name: string; rsvp_status: GuestPass['status']; party_size: number; invited_count: number | null }
    const [row] = await invitedCountSupported()
      ? await db<Row[]>`SELECT g.id, g.name, g.rsvp_status, g.party_size, g.invited_count FROM guests g JOIN events e ON e.id = g.event_id WHERE g.id = ${id} AND e.slug = ${slug}`
      : await db<Row[]>`SELECT g.id, g.name, g.rsvp_status, g.party_size, NULL::integer AS invited_count FROM guests g JOIN events e ON e.id = g.event_id WHERE g.id = ${id} AND e.slug = ${slug}`
    return row ? { id: row.id, name: row.name, invited: row.invited_count, status: row.rsvp_status, party: row.party_size } : null
  } catch (error) {
    console.error('No se pudo leer la invitación personal', error)
    return null
  }
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const event = await getInvitation((await params).slug)
  if (!event) return { title: 'Invitación no disponible', robots: { index: false } }
  const date = event.event_date ? new Date(event.event_date.slice(0, 10) + 'T12:00:00-03:00').toLocaleDateString('es-AR', { day: 'numeric', month: 'long', year: 'numeric' }) : ''
  const description = [event.content?.headline, date, event.venue].filter(Boolean).join(' · ') || 'Abrí la invitación y confirmá tu asistencia.'
  const image = httpUrl(event.content?.photo_url)
  return {
    title: { absolute: event.event_name },
    description,
    robots: { index: false, follow: false },
    openGraph: { title: event.event_name, description, type: 'website', ...(image ? { images: [image] } : {}) },
  }
}

export default async function Page({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ i?: string }> }) {
  const [{ slug }, query] = await Promise.all([params, searchParams])
  const event = await getInvitation(slug)
  if (!event) notFound()
  const guest = await getGuestPass(slug, typeof query.i === 'string' ? query.i : undefined)
  return <Invitation event={event} guest={guest} />
}
