import type { Metadata } from 'next'
import { notFound, permanentRedirect } from 'next/navigation'
import { httpUrl } from '@/lib/catalog'
import { getGuestPass, getInvitation } from '@/lib/public-invitation'
import { guestCode } from '@/lib/slug'
import Invitation from '@/app/inv/Invitation'

export const dynamic = 'force-dynamic'

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<{ i?: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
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

export default async function Page({ params, searchParams }: Props) {
  const [{ slug }, query] = await Promise.all([params, searchParams])
  const event = await getInvitation(slug)
  if (!event) notFound()
  // Enlaces anteriores (?i=<id completo>): pasan al enlace corto, que es el que se comparte ahora.
  if (typeof query.i === 'string') {
    const guest = await getGuestPass(slug, { id: query.i })
    if (guest) permanentRedirect(`/${slug}/${guestCode(guest)}`)
  }
  return <Invitation event={event} />
}
