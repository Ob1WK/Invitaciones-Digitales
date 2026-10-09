import { getSession } from '@/lib/auth/session'
import { db } from '@/lib/db'
import { getEventForClient } from '@/lib/data'
import { redirect } from 'next/navigation'
import GiftsClient from './GiftsClient'
import styles from '../dashboard.module.css'

export default async function RegalosPage() {
  const user = await getSession()
  if (!user || user.role !== 'client') redirect('/login')
  if (user.payment_status !== 'approved' || user.plan_id !== 'full') redirect('/dashboard')
  const event = await getEventForClient(user.userId)
  if (!event || event.event_type === 'invitation') redirect('/dashboard')

  const gifts = await db<Array<{
    id: string; event_id: string; name: string; description: string | null
    image_url: string | null; store_url: string | null; price_range: string | null
    status: 'available' | 'reserved' | 'delivered'; reserved_by: string | null
    delivered_at: string | null; created_at: string
  }>>`SELECT * FROM gifts WHERE event_id = ${event.id} ORDER BY created_at`

  return (
    <div className={styles.page}>
      <div className={styles.pageHeader}>
        <div>
          <h1 className={styles.pageTitle}>Lista de regalos</h1>
          <p className={styles.pageSubtitle}>Gestioná y actualizá los regalos de tu evento</p>
        </div>
      </div>
      <GiftsClient initialGifts={gifts} eventId={event.id} />
    </div>
  )
}
