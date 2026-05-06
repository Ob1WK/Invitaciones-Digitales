// @ts-nocheck
import { createAdminClient } from '@/lib/supabase/server'
import Link from 'next/link'
import styles from '../../admin.module.css'
import UploadZone from './UploadZone'
import MarkTemplateReady from './MarkTemplateReady'

const TEMPLATE_LABELS: Record<string, string> = {
  'boda-template-1-romantico': 'Romántico',
  'boda-template-2-moderno':   'Moderno',
  'boda-template-3-boho':      'Boho',
  'boda-template-4-artdeco':   'Art Deco',
  'boda-template-5-editorial': 'Editorial',
  'boda-template-6-acuarela':  'Acuarela',
}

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

        <div className={styles.detailCard}>
          <h2 className={styles.detailCardTitle}>Selección de Plantilla</h2>
          {event?.template_id ? (
            <div className={styles.infoList}>
              <div className={styles.infoItem}>
                <span className={styles.infoLabel}>Plantilla:</span>
                <span className={styles.infoValue}>
                  {TEMPLATE_LABELS[event.template_id] ?? event.template_id}
                </span>
              </div>
              <div className={styles.infoItem}>
                <span className={styles.infoLabel}>Color principal:</span>
                <span className={styles.infoValue} style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span style={{ display: 'inline-block', width: '16px', height: '16px', background: event.primary_color, borderRadius: '50%', border: '1px solid rgba(0,0,0,0.1)', flexShrink: 0 }} />
                  {event.primary_color}
                </span>
              </div>
              <div className={styles.infoItem}>
                <span className={styles.infoLabel}>Color secundario:</span>
                <span className={styles.infoValue} style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span style={{ display: 'inline-block', width: '16px', height: '16px', background: event.secondary_color, borderRadius: '50%', border: '1px solid rgba(0,0,0,0.1)', flexShrink: 0 }} />
                  {event.secondary_color}
                </span>
              </div>
              <div className={styles.infoItem}>
                <span className={styles.infoLabel}>Estado:</span>
                <span>
                  {event.template_status === 'ready'
                    ? <span className={styles.badgeActive}>Lista ✓</span>
                    : <span className={styles.badgeInactive}>Pendiente</span>
                  }
                </span>
              </div>
              {event.template_status === 'pending' && (
                <div style={{ marginTop: '8px' }}>
                  <MarkTemplateReady clientId={id} />
                </div>
              )}
              <div style={{ marginTop: '8px' }}>
                <a
                  href={`/templates/${event.template_id}.html`}
                  target="_blank"
                  rel="noreferrer"
                  className={styles.infoValueLink}
                  style={{ fontSize: '0.82rem' }}
                >
                  Ver plantilla ↗
                </a>
              </div>
            </div>
          ) : (
            <p style={{ fontSize: '0.88rem', color: 'var(--text-soft)' }}>
              El cliente aún no eligió una plantilla.
            </p>
          )}
        </div>
      </div>
    </div>
  )
}
