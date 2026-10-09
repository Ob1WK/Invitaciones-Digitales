import { getSession } from '@/lib/auth/session'
import { db } from '@/lib/db'
import { getClient, getEventForClient } from '@/lib/data'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import styles from './dashboard.module.css'
import CopyInviteLink from './CopyInviteLink'
import Checkout from './Checkout'
import { getCatalog } from '@/lib/checkout'

export default async function DashboardPage() {
  const user = await getSession()
  if (!user || user.role !== 'client') redirect('/login')
  const [event, client] = await Promise.all([getEventForClient(user.userId), getClient(user.userId)])
  if (!client) redirect('/login')
  if (user.payment_status !== 'approved') return <Checkout account={client} catalog={await getCatalog()} />

  // Contadores
  let confirmed = 0, pending = 0, declined = 0, totalGuests = 0
  let totalGifts = 0, availableGifts = 0, deliveredGifts = 0

  if (event) {
    if (event.event_type !== 'gift_list') {
      const guests = await db<Array<{ rsvp_status: string; party_size: number }>>`
        SELECT rsvp_status, party_size FROM guests WHERE event_id = ${event.id}
      `
      totalGuests = guests.length
      confirmed = guests
        .filter(g => g.rsvp_status === 'confirmed')
        .reduce((total, guest) => total + (guest.party_size || 1), 0)
      pending = guests.filter(g => g.rsvp_status === 'pending').length
      declined = guests.filter(g => g.rsvp_status === 'declined').length
    }
    if (event.event_type !== 'invitation') {
      const gifts = await db<Array<{ status: string }>>`SELECT status FROM gifts WHERE event_id = ${event.id}`
      totalGifts = gifts.length
      availableGifts = gifts.filter(g => g.status === 'available').length
      deliveredGifts = gifts.filter(g => g.status === 'delivered').length
    }
  }

  const capacityPct = event?.max_capacity ? Math.round((confirmed / event.max_capacity) * 100) : null

  return (
    <div className={styles.page}>
      <div className={styles.pageHeader}>
        <div>
          <h1 className={styles.pageTitle}>Hola, {client?.full_name?.split(' ')[0] ?? 'bienvenida'} 👋</h1>
          <p className={styles.pageSubtitle}>
            {event?.event_date
              ? `Tu evento es el ${new Date(event.event_date.slice(0,10) + 'T12:00:00-03:00').toLocaleDateString('es-AR', { day: 'numeric', month: 'long', year: 'numeric' })}`
              : 'Panel de tu evento'}
          </p>
        </div>
      </div>

      <Link href="/dashboard/editar" className={styles.btnPrimary}>Editar mi invitación →</Link>
      {event?.slug && <CopyInviteLink slug={event.slug} />}

      {/* Stats invitados */}
      {user.plan_id !== 'whatsapp' && (
        <div className={styles.statsSection}>
          <h2 className={styles.sectionTitle}>Invitados</h2>
          <div className={styles.statsGrid}>
            <div className={styles.statCard}><span className={styles.statNum}>{totalGuests}</span><span className={styles.statLabel}>Total</span></div>
            <div className={`${styles.statCard} ${styles.statCardGreen}`}><span className={styles.statNum}>{confirmed}</span><span className={styles.statLabel}>Confirmados ✓</span></div>
            <div className={`${styles.statCard} ${styles.statCardAmber}`}><span className={styles.statNum}>{pending}</span><span className={styles.statLabel}>Sin respuesta</span></div>
            <div className={`${styles.statCard} ${styles.statCardRed}`}><span className={styles.statNum}>{declined}</span><span className={styles.statLabel}>No asisten</span></div>
          </div>
          {event?.max_capacity && capacityPct !== null && (
            <div className={styles.capacityBar}>
              <div className={styles.capacityInfo}>
                <span>{confirmed} de {event.max_capacity} lugares ocupados</span>
                <span className={styles.capacityPct}>{capacityPct}%</span>
              </div>
              <div className={styles.barTrack}><div className={styles.barFill} style={{ width: `${Math.min(capacityPct, 100)}%` }} /></div>
              <p className={styles.capacityFree}>
                {event.max_capacity - confirmed > 0
                  ? `Quedan ${event.max_capacity - confirmed} lugares disponibles`
                  : '¡Capacidad completa!'}
              </p>
            </div>
          )}
          <Link href="/dashboard/invitados" className={styles.btnPrimary}>Gestionar invitados →</Link>
        </div>
      )}

      {/* Stats regalos */}
      {user.plan_id === 'full' && (
        <div className={styles.statsSection}>
          <h2 className={styles.sectionTitle}>Lista de regalos</h2>
          <div className={styles.statsGrid}>
            <div className={styles.statCard}><span className={styles.statNum}>{totalGifts}</span><span className={styles.statLabel}>Total regalos</span></div>
            <div className={`${styles.statCard} ${styles.statCardAmber}`}><span className={styles.statNum}>{availableGifts}</span><span className={styles.statLabel}>Disponibles</span></div>
            <div className={`${styles.statCard} ${styles.statCardGreen}`}><span className={styles.statNum}>{deliveredGifts}</span><span className={styles.statLabel}>Entregados</span></div>
          </div>
          <Link href="/dashboard/regalos" className={styles.btnPrimary}>Gestionar regalos →</Link>
        </div>
      )}
    </div>
  )
}
