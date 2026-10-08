'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import styles from '../../admin.module.css'

export default function NuevoClientePage() {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [form, setForm] = useState({
    email: '', full_name: '',
    event_name: '', event_type: 'both',
    event_date: '', venue: '', max_capacity: '',
    custom_url: '', slug: '',
    password: '',
  })

  function set(k: string, v: string) { setForm(f => ({ ...f, [k]: v })) }

  // Auto-generar slug desde event_name
  function handleEventName(v: string) {
    set('event_name', v)
    set('slug', v.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''))
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError('')

    const res = await fetch('/api/admin/clients', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
    })

    const data = await res.json()
    if (!res.ok) {
      setError(data.error || 'Error al crear el cliente')
      setLoading(false)
      return
    }
    router.push('/admin/clientes')
  }

  return (
    <div className={styles.page}>
      <div className={styles.pageHeader}>
        <h1 className={styles.pageTitle}>Nuevo cliente</h1>
      </div>

      <form onSubmit={handleSubmit} className={styles.formCard}>
        <div className={styles.formSection}>
          <h2 className={styles.formSectionTitle}>Datos del cliente</h2>
          <div className={styles.formGrid}>
            <div className={styles.formGroup}>
              <label className={styles.formLabel}>Email *</label>
              <input required type="email" className={styles.formInput}
                value={form.email} onChange={e => set('email', e.target.value)}
                placeholder="cliente@email.com" />
            </div>
            <div className={styles.formGroup}>
              <label className={styles.formLabel}>Contraseña *</label>
              <input required type="password" className={styles.formInput}
                autoComplete="new-password"
                value={form.password} onChange={e => set('password', e.target.value)}
                placeholder="Ej: boda2025" />
            </div>
            <div className={styles.formGroup}>
              <label className={styles.formLabel}>Nombre completo</label>
              <input type="text" className={styles.formInput}
                value={form.full_name} onChange={e => set('full_name', e.target.value)}
                placeholder="Naza & Gaby" />
            </div>
          </div>
        </div>

        <div className={styles.formSection}>
          <h2 className={styles.formSectionTitle}>Datos del evento</h2>
          <div className={styles.formGrid}>
            <div className={styles.formGroup}>
              <label className={styles.formLabel}>Nombre del evento *</label>
              <input required type="text" className={styles.formInput}
                value={form.event_name} onChange={e => handleEventName(e.target.value)}
                placeholder="Boda de Naza & Gaby" />
            </div>
            <div className={styles.formGroup}>
              <label className={styles.formLabel}>Tipo *</label>
              <select className={styles.formSelect} value={form.event_type} onChange={e => set('event_type', e.target.value)}>
                <option value="invitation">Solo invitación</option>
                <option value="gift_list">Solo lista de regalos</option>
                <option value="both">Ambas</option>
              </select>
            </div>
            <div className={styles.formGroup}>
              <label className={styles.formLabel}>Fecha del evento</label>
              <input type="date" className={styles.formInput}
                value={form.event_date} onChange={e => set('event_date', e.target.value)} />
            </div>
            <div className={styles.formGroup}>
              <label className={styles.formLabel}>Lugar</label>
              <input type="text" className={styles.formInput}
                value={form.venue} onChange={e => set('venue', e.target.value)}
                placeholder="Estancia La Soñada, Luján" />
            </div>
            <div className={styles.formGroup}>
              <label className={styles.formLabel}>Capacidad máxima</label>
              <input type="number" className={styles.formInput} min="1"
                value={form.max_capacity} onChange={e => set('max_capacity', e.target.value)}
                placeholder="150" />
            </div>
            <div className={styles.formGroup}>
              <label className={styles.formLabel}>Slug (URL) *</label>
              <input required type="text" className={styles.formInput}
                value={form.slug} onChange={e => set('slug', e.target.value)}
                placeholder="boda-naza-gaby" />
              <span className={styles.formHint}>Se usa como identificador único</span>
            </div>
            <div className={`${styles.formGroup} ${styles.formGroupFull}`}>
              <label className={styles.formLabel}>URL de la invitación (si ya está deployada)</label>
              <input type="url" className={styles.formInput}
                value={form.custom_url} onChange={e => set('custom_url', e.target.value)}
                placeholder="https://boda-naza-gaby.vercel.app" />
            </div>
          </div>
        </div>

        {error && <p className={styles.formError}>{error}</p>}

        <div className={styles.formActions}>
          <button type="button" className={styles.btnGhost} onClick={() => router.back()}>Cancelar</button>
          <button type="submit" className={styles.btnPrimary} disabled={loading}>
            {loading ? 'Creando...' : 'Crear cliente ♡'}
          </button>
        </div>
      </form>
    </div>
  )
}
