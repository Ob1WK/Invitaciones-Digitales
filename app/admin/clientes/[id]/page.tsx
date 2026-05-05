// @ts-nocheck
import { createAdminClient } from '@/lib/supabase/server'
import Link from 'next/link'
import styles from '../../admin.module.css'
import UploadZone from './UploadZone'

export default async function ClientDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const supabase = createAdminClient()
  const { id } = await params

  const { data: client } = await supabase
    .from('clients')
    .select('*, events(*)')
    .eq('id', id)
    .single()

  if (!client) {
    return <div className={styles.page}>Cliente no encontrado</div>
  }

  const event = client.events?.[0]

  return (
    <div className={styles.page}>
      <div className={styles.pageHeader}>
        <div>
          <Link href="/admin/clientes" className={styles.backLink}>← Volver a clientes</Link>
          <h1 className={styles.pageTitle}>{client.full_name || client.email}</h1>
        </div>
      </div>

      <div className={styles.detailGrid}>
        <div className={styles.detailCard}>
          <h2 className={styles.detailCardTitle}>Información del Evento</h2>
          <div className={styles.infoList}>
            <div className={styles.infoItem}>
              <span className={styles.infoLabel}>Evento:</span>
              <span className={styles.infoValue}>{event?.event_name || '—'}</span>
            </div>
            <div className={styles.infoItem}>
              <span className={styles.infoLabel}>Slug (URL):</span>
              <span className={styles.infoValue}>{event?.slug || '—'}</span>
            </div>
            <div className={styles.infoItem}>
              <span className={styles.infoLabel}>Ruta pública:</span>
              <a href={`/inv/${event?.slug}/index.html`} target="_blank" className={styles.infoValueLink}>
                /inv/{event?.slug} ↗
              </a>
            </div>
          </div>
        </div>

        <div className={styles.detailCard}>
          <h2 className={styles.detailCardTitle}>Archivos de la Invitación</h2>
          <p className={styles.detailCardDesc}>
            Subí aquí el `index.html`, `style.css` y demás archivos de la invitación. 
            Se guardarán en Supabase Storage y se verán en la URL del evento.
          </p>
          <UploadZone clientId={id} />
        </div>
      </div>
    </div>
  )
}
