'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import styles from '../dashboard.module.css'

const TEMPLATES = [
  { id: 'boda-template-1-romantico', label: 'Romántico' },
  { id: 'boda-template-2-moderno',   label: 'Moderno' },
  { id: 'boda-template-3-boho',      label: 'Boho' },
  { id: 'boda-template-4-artdeco',   label: 'Art Deco' },
  { id: 'boda-template-5-editorial', label: 'Editorial' },
  { id: 'boda-template-6-acuarela',  label: 'Acuarela' },
]

type Props = {
  currentTemplateId: string | null
  currentPrimary: string
  currentSecondary: string
  currentStatus: string | null
}

export default function TemplateSelector({ currentTemplateId, currentPrimary, currentSecondary, currentStatus }: Props) {
  const router = useRouter()
  const [selected, setSelected]         = useState(currentTemplateId ?? '')
  const [primary, setPrimary]           = useState(currentPrimary)
  const [secondary, setSecondary]       = useState(currentSecondary)
  const [loading, setLoading]           = useState(false)
  const [error, setError]               = useState('')
  const [submitted, setSubmitted]       = useState(false)
  const [fullscreenId, setFullscreenId] = useState<string | null>(null)

  // Bloquea scroll cuando el modal está abierto
  useEffect(() => {
    if (fullscreenId) {
      document.body.style.overflow = 'hidden'
    } else {
      document.body.style.overflow = ''
    }
    return () => { document.body.style.overflow = '' }
  }, [fullscreenId])

  // Cierra el modal con Escape
  useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (e.key === 'Escape') setFullscreenId(null) }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [])

  const templateLabel = TEMPLATES.find(t => t.id === (submitted ? selected : currentTemplateId))?.label ?? currentTemplateId

  // Estado: ya eligió plantilla
  if ((currentStatus === 'pending' || currentStatus === 'ready') && !submitted) {
    return (
      <div className={styles.statsSection} style={{ textAlign: 'center', padding: '48px 28px' }}>
        {currentStatus === 'ready' ? (
          <>
            <p style={{ fontSize: '2.5rem', marginBottom: '16px' }}>✓</p>
            <h2 className={styles.sectionTitle}>¡Tu invitación está lista!</h2>
            <p style={{ color: 'var(--text-soft)', fontSize: '0.88rem', marginBottom: '8px' }}>
              Plantilla: <strong>{templateLabel}</strong>
            </p>
            <div style={{ display: 'flex', justifyContent: 'center', gap: '12px', marginBottom: '16px' }}>
              <ColorDot color={currentPrimary} label="Principal" />
              <ColorDot color={currentSecondary} label="Secundario" />
            </div>
            <p style={{ color: 'var(--green)', fontSize: '0.88rem' }}>
              Ya podés ver tu invitación en el panel principal.
            </p>
          </>
        ) : (
          <>
            <p style={{ fontSize: '2.5rem', marginBottom: '16px' }}>⏳</p>
            <h2 className={styles.sectionTitle}>Selección recibida</h2>
            <p style={{ color: 'var(--text-soft)', fontSize: '0.88rem', marginBottom: '8px' }}>
              Plantilla elegida: <strong>{templateLabel}</strong>
            </p>
            <div style={{ display: 'flex', justifyContent: 'center', gap: '12px', marginBottom: '16px' }}>
              <ColorDot color={currentPrimary} label="Principal" />
              <ColorDot color={currentSecondary} label="Secundario" />
            </div>
            <p style={{ color: 'var(--amber)', fontSize: '0.88rem' }}>
              Estamos preparando tu invitación. Te avisaremos cuando esté lista.
            </p>
          </>
        )}
      </div>
    )
  }

  // Estado: recién envió el form
  if (submitted) {
    return (
      <div className={styles.statsSection} style={{ textAlign: 'center', padding: '48px 28px' }}>
        <p style={{ fontSize: '2.5rem', marginBottom: '16px' }}>⏳</p>
        <h2 className={styles.sectionTitle}>¡Listo! Selección enviada</h2>
        <p style={{ color: 'var(--text-soft)', fontSize: '0.88rem', marginBottom: '8px' }}>
          Plantilla elegida: <strong>{templateLabel}</strong>
        </p>
        <div style={{ display: 'flex', justifyContent: 'center', gap: '12px', marginBottom: '16px' }}>
          <ColorDot color={primary} label="Principal" />
          <ColorDot color={secondary} label="Secundario" />
        </div>
        <p style={{ color: 'var(--amber)', fontSize: '0.88rem' }}>
          Estamos preparando tu invitación. Te avisaremos cuando esté lista.
        </p>
      </div>
    )
  }

  async function handleSubmit() {
    if (!selected) { setError('Elegí una plantilla primero'); return }
    setLoading(true)
    setError('')
    const res = await fetch('/api/dashboard/template', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ template_id: selected, primary_color: primary, secondary_color: secondary }),
    })
    const data = await res.json()
    if (!res.ok) { setError(data.error || 'Error al guardar'); setLoading(false); return }
    setSubmitted(true)
    router.refresh()
  }

  function handleSelectFromModal(id: string) {
    setSelected(id)
    setFullscreenId(null)
  }

  return (
    <>
      {/* Modal pantalla completa */}
      {fullscreenId && (
        <div style={{
          position: 'fixed', inset: 0, zIndex: 9999,
          display: 'flex', flexDirection: 'column',
          background: '#0d0d0d',
        }}>
          {/* Barra superior del modal */}
          <div style={{
            display: 'flex', alignItems: 'center', justifyContent: 'space-between',
            padding: '12px 20px',
            background: 'rgba(255,255,255,0.05)',
            borderBottom: '1px solid rgba(255,255,255,0.1)',
            flexShrink: 0,
          }}>
            <span style={{ color: 'rgba(255,255,255,0.7)', fontSize: '0.82rem', letterSpacing: '0.1em', textTransform: 'uppercase' }}>
              {TEMPLATES.find(t => t.id === fullscreenId)?.label}
            </span>
            <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
              <button
                onClick={() => handleSelectFromModal(fullscreenId)}
                style={{
                  background: 'var(--gold)', color: '#fff', border: 'none',
                  padding: '8px 20px', borderRadius: '100px',
                  fontSize: '0.78rem', letterSpacing: '0.08em',
                  cursor: 'pointer', fontFamily: 'var(--sans)',
                }}
              >
                {selected === fullscreenId ? 'Seleccionada ✓' : 'Seleccionar esta plantilla'}
              </button>
              <button
                onClick={() => setFullscreenId(null)}
                style={{
                  background: 'rgba(255,255,255,0.1)', color: '#fff', border: 'none',
                  width: '36px', height: '36px', borderRadius: '50%',
                  fontSize: '1rem', cursor: 'pointer', display: 'flex',
                  alignItems: 'center', justifyContent: 'center', flexShrink: 0,
                }}
                title="Cerrar (Esc)"
              >
                ✕
              </button>
            </div>
          </div>
          {/* Iframe a pantalla completa */}
          <iframe
            src={`/templates/${fullscreenId}.html`}
            style={{ flex: 1, border: 'none', width: '100%' }}
            title={TEMPLATES.find(t => t.id === fullscreenId)?.label}
          />
        </div>
      )}

      {/* Grid de plantillas */}
      <div className={styles.statsSection}>
        <h2 className={styles.sectionTitle}>Elegí tu diseño</h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '20px' }}>
          {TEMPLATES.map(t => (
            <div
              key={t.id}
              style={{
                border: selected === t.id ? '2px solid var(--gold)' : '1px solid var(--border)',
                borderRadius: '12px',
                overflow: 'hidden',
                background: selected === t.id ? 'rgba(201,168,118,0.05)' : 'var(--white)',
                boxShadow: selected === t.id ? '0 4px 20px rgba(201,168,118,0.25)' : 'none',
                transition: 'all 0.2s',
              }}
            >
              {/* Preview iframe escalado */}
              <button
                type="button"
                onClick={() => setSelected(t.id)}
                style={{
                  display: 'block', width: '100%', padding: 0,
                  border: 'none', cursor: 'pointer', background: 'transparent',
                  textAlign: 'left',
                }}
                title={`Seleccionar ${t.label}`}
              >
                <div style={{ width: '100%', height: '200px', overflow: 'hidden', background: '#faf5f0', position: 'relative' }}>
                  <iframe
                    src={`/templates/${t.id}.html`}
                    style={{
                      width: '1200px', height: '750px',
                      transform: 'scale(0.25)', transformOrigin: 'top left',
                      pointerEvents: 'none', border: 'none',
                    }}
                    tabIndex={-1}
                    title={t.label}
                  />
                </div>
              </button>

              {/* Footer de la card */}
              <div style={{ padding: '12px 16px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderTop: '1px solid var(--border)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <button
                    type="button"
                    onClick={() => setSelected(t.id)}
                    style={{ fontFamily: 'var(--serif)', fontSize: '1rem', color: 'var(--text)', background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}
                  >
                    {t.label}
                  </button>
                  {selected === t.id && (
                    <span style={{ color: 'var(--gold-dark)', fontSize: '0.72rem' }}>✓</span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setFullscreenId(t.id)}
                  style={{
                    fontSize: '0.72rem', color: 'var(--gold-dark)',
                    background: 'none', border: 'none', cursor: 'pointer',
                    letterSpacing: '0.04em', padding: '4px 0',
                    textDecoration: 'underline', textUnderlineOffset: '3px',
                  }}
                >
                  Ver completa ↗
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Colores */}
      <div className={styles.statsSection}>
        <h2 className={styles.sectionTitle}>Colores</h2>
        <div style={{ display: 'flex', gap: '40px', flexWrap: 'wrap', alignItems: 'flex-end' }}>
          <div className={styles.formGroup}>
            <label className={styles.formLabel}>Color principal</label>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginTop: '6px' }}>
              <input
                type="color" value={primary} onChange={e => setPrimary(e.target.value)}
                style={{ width: '48px', height: '40px', padding: '2px 3px', border: '1px solid var(--border)', borderRadius: '8px', cursor: 'pointer', background: 'var(--cream)' }}
              />
              <span style={{ fontSize: '0.85rem', color: 'var(--text-mid)', fontFamily: 'monospace' }}>{primary}</span>
            </div>
          </div>
          <div className={styles.formGroup}>
            <label className={styles.formLabel}>Color secundario</label>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginTop: '6px' }}>
              <input
                type="color" value={secondary} onChange={e => setSecondary(e.target.value)}
                style={{ width: '48px', height: '40px', padding: '2px 3px', border: '1px solid var(--border)', borderRadius: '8px', cursor: 'pointer', background: 'var(--cream)' }}
              />
              <span style={{ fontSize: '0.85rem', color: 'var(--text-mid)', fontFamily: 'monospace' }}>{secondary}</span>
            </div>
          </div>
          <div style={{ display: 'flex', gap: '8px', alignItems: 'center', marginBottom: '2px' }}>
            <ColorDot color={primary} label="Principal" />
            <ColorDot color={secondary} label="Secundario" />
          </div>
        </div>
      </div>

      {error && <p className={styles.formError}>{error}</p>}

      <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '8px' }}>
        <button className={styles.btnPrimary} onClick={handleSubmit} disabled={loading || !selected}>
          {loading ? 'Guardando...' : 'Confirmar elección ✦'}
        </button>
      </div>
    </>
  )
}

function ColorDot({ color, label }: { color: string; label: string }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
      <span style={{
        display: 'inline-block', width: '20px', height: '20px',
        background: color, borderRadius: '50%', border: '1px solid var(--border)', flexShrink: 0,
      }} />
      <span style={{ fontSize: '0.72rem', color: 'var(--text-soft)' }}>{label}</span>
    </div>
  )
}
