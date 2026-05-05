// @ts-nocheck
import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import styles from './dashboard.module.css'

export default async function DashboardPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: event } = await supabase.from('events').select('*').eq('client_id', user.id).single()
  const { data: client } = await supabase.from('clients').select('*').eq('id', user.id).single()

  // Contadores
  let confirmed = 0, pending = 0, declined = 0, totalGuests = 0
  let totalGifts = 0, availableGifts = 0, deliveredGifts = 0

  if (event) {
    if (event.event_type !== 'gift_list') {
      const { data: guests } = await supabase.from('guests').select('rsvp_status').eq('event_id', event.id)
      totalGuests = guests?.length ?? 0
      confirmed = guests?.filter(g => g.rsvp_status === 'confirmed').length ?? 0
      pending = guests?.filter(g => g.rsvp_status === 'pending').length ?? 0
      declined = guests?.filter(g => g.rsvp_status === 'declined').length ?? 0
    }
    if (event.event_type !== 'invitation') {
      const { data: gifts } = await supabase.from('gifts').select('status').eq('event_id', event.id)
      totalGifts = gifts?.length ?? 0
      availableGifts = gifts?.filter(g => g.status === 'available').length ?? 0
      deliveredGifts = gifts?.filter(g => g.status === 'delivered').length ?? 0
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
              ? `Tu evento es el ${new Date(event.event_date).toLocaleDateString('es-AR', { day: 'numeric', month: 'long', year: 'numeric' })}`
              : 'Panel de tu evento'}
          </p>
        </div>
        {event?.custom_url && (
          <a href={event.custom_url} target="_blank" rel="noreferrer" className={styles.btnGhost}>
            Ver mi invitación ↗
          </a>
        )}
      </div>

      {/* Stats invitados */}
      {event?.event_type !== 'gift_list' && (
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
      {event?.event_type !== 'invitation' && (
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
