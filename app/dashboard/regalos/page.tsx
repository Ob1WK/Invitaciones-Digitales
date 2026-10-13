import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { getSession } from '@/lib/auth/session'
import { db } from '@/lib/db'
import { getEventForClient } from '@/lib/data'
import { hasFeature } from '@/lib/catalog'
import s from '@/components/panel/panel.module.css'
import GiftsClient from './GiftsClient'

export const metadata: Metadata = { title: 'Lista de regalos' }

export default async function RegalosPage() {
  const user = await getSession()
  if (!user || user.role !== 'client') redirect('/login')
  if (user.payment_status !== 'approved' || !hasFeature(user.plan_id, 'gifts')) redirect('/dashboard')
  const event = await getEventForClient(user.userId)
  if (!event || event.event_type === 'invitation') redirect('/dashboard')

  const gifts = await db<Array<{
    id: string; event_id: string; name: string; description: string | null
    image_url: string | null; store_url: string | null; price_range: string | null
    status: 'available' | 'reserved' | 'delivered'; reserved_by: string | null
    delivered_at: string | null; created_at: string
  }>>`SELECT * FROM gifts WHERE event_id = ${event.id} ORDER BY created_at`

  return (
    <div className={s.page}>
      <header className={s.pageHeader}>
        <div>
          <p className={s.eyebrow}>Regalos</p>
          <h1 className={s.pageTitle}>Lista de regalos</h1>
          <p className={s.pageSubtitle}>Tus invitados ven esta lista en la invitación y reservan lo que van a regalar. Marcá cada regalo cuando lo recibas.</p>
        </div>
      </header>
      <GiftsClient initialGifts={[...gifts]} eventId={event.id} />
    </div>
  )
}
