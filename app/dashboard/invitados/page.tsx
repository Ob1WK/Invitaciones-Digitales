import { getSession } from '@/lib/auth/session'
import { db } from '@/lib/db'
import { getEventForClient } from '@/lib/data'
import { redirect } from 'next/navigation'
import GuestsClient from './GuestsClient'
import styles from '../dashboard.module.css'

export default async function InvitadosPage() {
  const user = await getSession()
  if (!user || user.role !== 'client') redirect('/login')
  if (user.payment_status !== 'approved' || !['panel','full'].includes(user.plan_id ?? '')) redirect('/dashboard')
  const event = await getEventForClient(user.userId)
  if (!event || event.event_type === 'gift_list') redirect('/dashboard')

  const guests = await db<Array<{
    id: string; event_id: string; name: string; phone: string | null
    rsvp_status: 'pending' | 'confirmed' | 'declined'; party_size: number
    responded_at: string | null; notes: string | null; created_at: string
  }>>`SELECT * FROM guests WHERE event_id = ${event.id} ORDER BY created_at`

  return (
    <div className={styles.page}>
      <div className={styles.pageHeader}>
        <div>
          <h1 className={styles.pageTitle}>Invitados</h1>
          <p className={styles.pageSubtitle}>
            {guests.length} invitados
            {event.max_capacity ? ` · capacidad: ${event.max_capacity}` : ''}
          </p>
        </div>
      </div>
      <GuestsClient
        initialGuests={guests}
        eventId={event.id}
        maxCapacity={event.max_capacity}
      />
    </div>
  )
}
