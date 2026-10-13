import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { getSession } from '@/lib/auth/session'
import { db } from '@/lib/db'
import { getEventForClient } from '@/lib/data'
import { hasFeature } from '@/lib/catalog'
import s from '@/components/panel/panel.module.css'
import GuestsClient from './GuestsClient'

export const metadata: Metadata = { title: 'Invitados' }

export default async function InvitadosPage() {
  const user = await getSession()
  if (!user || user.role !== 'client') redirect('/login')
  if (user.payment_status !== 'approved' || !hasFeature(user.plan_id, 'guests')) redirect('/dashboard')
  const event = await getEventForClient(user.userId)
  if (!event || event.event_type === 'gift_list') redirect('/dashboard')

  const guests = await db<Array<{
    id: string; event_id: string; name: string; phone: string | null; invited_count: number | null
    rsvp_status: 'pending' | 'confirmed' | 'declined'; party_size: number
    responded_at: string | null; notes: string | null; created_at: string
  }>>`SELECT * FROM guests WHERE event_id = ${event.id} ORDER BY created_at`

  return (
    <div className={s.page}>
      <header className={s.pageHeader}>
        <div>
          <p className={s.eyebrow}>Confirmaciones</p>
          <h1 className={s.pageTitle}>Invitados</h1>
          <p className={s.pageSubtitle}>Cada respuesta de tu invitación se suma acá. Si querés, cargá tu lista y mandá a cada invitado un enlace con su nombre y la cantidad de personas.</p>
        </div>
      </header>
      <GuestsClient initialGuests={guests.map(g => ({ ...g, invited_count: g.invited_count ?? null }))} eventId={event.id} slug={event.slug} eventName={event.event_name} maxCapacity={event.max_capacity} />
    </div>
  )
}
