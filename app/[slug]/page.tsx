import type { Metadata } from 'next'
import { notFound, permanentRedirect } from 'next/navigation'
import { getGuestPass, getInvitation } from '@/lib/public-invitation'
import { guestCode } from '@/lib/slug'
import Invitation from '@/app/inv/Invitation'

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<{ i?: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const event = await getInvitation((await params).slug)
  if (!event) return { title: 'Invitación no disponible', robots: { index: false } }
  const date = event.event_date ? new Date(event.event_date.slice(0, 10) + 'T12:00:00-03:00').toLocaleDateString('es-AR', { day: 'numeric', month: 'long', year: 'numeric' }) : ''
  const description = [event.content?.headline, date, event.venue].filter(Boolean).join(' · ') || 'Abrí la invitación y confirmá tu asistencia.'
  return {
    title: { absolute: event.event_name },
    description,
    robots: { index: false, follow: false },
    // La imagen para compartir la genera opengraph-image.tsx con los datos de la invitación.
    openGraph: { title: event.event_name, description, type: 'website', locale: 'es_AR' },
    twitter: { card: 'summary_large_image', title: event.event_name, description },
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
