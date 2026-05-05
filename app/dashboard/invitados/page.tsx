import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import GuestsClient from './GuestsClient'
import styles from '../dashboard.module.css'

export default async function InvitadosPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: event } = await supabase.from('events').select('*').eq('client_id', user.id).single()
  if (!event || event.event_type === 'gift_list') redirect('/dashboard')

  const { data: guests } = await supabase
    .from('guests').select('*').eq('event_id', event.id).order('created_at', { ascending: true })

  return (
    <div className={styles.page}>
      <div className={styles.pageHeader}>
        <div>
          <h1 className={styles.pageTitle}>Invitados</h1>
          <p className={styles.pageSubtitle}>
            {guests?.length ?? 0} invitados
            {event.max_capacity ? ` · capacidad: ${event.max_capacity}` : ''}
          </p>
        </div>
      </div>
      <GuestsClient
        initialGuests={guests ?? []}
        eventId={event.id}
        maxCapacity={event.max_capacity}
      />
    </div>
  )
}
