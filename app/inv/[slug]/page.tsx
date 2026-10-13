import type { Metadata } from 'next'
import { cache } from 'react'
import { notFound } from 'next/navigation'
import { db } from '@/lib/db'
import { httpUrl } from '@/lib/catalog'
import type { InvitationData } from '@/lib/invitation'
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

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const event = await getInvitation((await params).slug)
  if (!event) notFound()
  return <Invitation event={event} />
}
