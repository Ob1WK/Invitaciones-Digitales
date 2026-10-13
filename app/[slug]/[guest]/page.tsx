import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getGuestPass, getInvitation } from '@/lib/public-invitation'
import { parseGuestCode } from '@/lib/slug'
import Invitation from '@/app/inv/Invitation'

export const dynamic = 'force-dynamic'

type Props = { params: Promise<{ slug: string; guest: string }> }

// Enlace personal: /<dirección>/<nombre-del-invitado>-<código>. La invitación es la misma, con el nombre y la cantidad de personas.
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const event = await getInvitation((await params).slug)
  if (!event) return { title: 'Invitación no disponible', robots: { index: false } }
  return {
    title: { absolute: event.event_name },
    description: 'Abrí tu invitación y confirmá tu asistencia.',
    robots: { index: false, follow: false },
  }
}

export default async function Page({ params }: Props) {
  const { slug, guest: segment } = await params
  const code = parseGuestCode(segment)
  if (!code) notFound()
  const event = await getInvitation(slug)
  if (!event) notFound()
  const guest = await getGuestPass(slug, { code })
  if (!guest) notFound()
  return <Invitation event={event} guest={guest} />
}
