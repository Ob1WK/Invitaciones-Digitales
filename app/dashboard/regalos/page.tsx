import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import GiftsClient from './GiftsClient'
import styles from '../dashboard.module.css'

export default async function RegalosPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: event } = await supabase.from('events').select('*').eq('client_id', user.id).single()
  if (!event || event.event_type === 'invitation') redirect('/dashboard')

  const { data: gifts } = await supabase
    .from('gifts').select('*').eq('event_id', event.id).order('created_at', { ascending: true })

  return (
    <div className={styles.page}>
      <div className={styles.pageHeader}>
        <div>
          <h1 className={styles.pageTitle}>Lista de regalos</h1>
          <p className={styles.pageSubtitle}>Gestioná y actualizá los regalos de tu evento</p>
        </div>
      </div>
      <GiftsClient initialGifts={gifts ?? []} eventId={event.id} />
    </div>
  )
}
