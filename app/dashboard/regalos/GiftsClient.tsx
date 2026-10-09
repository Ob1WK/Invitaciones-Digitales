'use client'

import { request } from '@/lib/request'
import { useState } from 'react'
import styles from '../dashboard.module.css'
import { httpUrl } from '@/lib/catalog'

type Gift = {
  id: string; event_id: string; name: string; description: string | null
  image_url: string | null; store_url: string | null; price_range: string | null
  status: 'available' | 'reserved' | 'delivered'
  reserved_by: string | null; delivered_at: string | null; created_at: string
}

const STATUS_LABEL = { available: 'Disponible', reserved: 'Reservado', delivered: 'Entregado ✓' }
const STATUS_CLASS = { available: styles.giftAvailable, reserved: styles.giftReserved, delivered: styles.giftDelivered }

export default function GiftsClient({ initialGifts, eventId }: { initialGifts: Gift[]; eventId: string }) {
  const [gifts, setGifts] = useState<Gift[]>(initialGifts)
  const [showForm, setShowForm] = useState(false)
  const [saving, setSaving] = useState(false)
  const [updating, setUpdating] = useState<string | null>(null)
  const [form, setForm] = useState({ name: '', description: '', price_range: '', image_url: '', store_url: '' })

  function setF(k: string, v: string) { setForm(f => ({ ...f, [k]: v })) }

  const available = gifts.filter(g => g.status === 'available').length
  const reserved = gifts.filter(g => g.status === 'reserved').length
  const delivered = gifts.filter(g => g.status === 'delivered').length

  async function addGift(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    const res = await request('/api/gifts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ event_id: eventId, ...form }),
    })
    const data = await res.json()
    if (res.ok && data.gift) {
      setGifts(g => [...g, data.gift])
      setForm({ name: '', description: '', price_range: '', image_url: '', store_url: '' })
      setShowForm(false)
    }
    setSaving(false)
  }

  async function markDelivered(id: string) {
    if (!confirm('¿Marcar este regalo como entregado?')) return
    setUpdating(id)
    const res = await request(`/api/gifts/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'delivered' }),
    })
    if (!res.ok) { setUpdating(null); return }
    setGifts(g => g.map(gift => gift.id === id
      ? { ...gift, status: 'delivered', delivered_at: new Date().toISOString() }
      : gift
    ))
    setUpdating(null)
  }

  async function deleteGift(id: string, status: string) {
    if (status !== 'available') { alert('Solo podés eliminar regalos disponibles.'); return }
    if (!confirm('¿Eliminar este regalo?')) return
    const res = await request(`/api/gifts/${id}`, { method: 'DELETE' })
    if (res.ok) setGifts(g => g.filter(gift => gift.id !== id))
  }

  return (
    <div>
      {/* Stats */}
      <div className={styles.statsRow}>
        <div className={`${styles.miniStat} ${styles.miniStatAmber}`}>Disponibles: <strong>{available}</strong></div>
        <div className={styles.miniStat}>Reservados: <strong>{reserved}</strong></div>
        <div className={`${styles.miniStat} ${styles.miniStatGreen}`}>Entregados: <strong>{delivered}</strong></div>
      </div>

      {/* Toolbar */}
      <div className={styles.toolbarRow}>
        <div />
        <button className={styles.btnPrimary} onClick={() => setShowForm(v => !v)}>
          + Agregar regalo
        </button>
      </div>

      {/* Form */}
      {showForm && (
        <form onSubmit={addGift} className={styles.formCard}>
          <h3 className={styles.formSectionTitle}>Nuevo regalo</h3>
          <div className={styles.formGrid}>
            <div className={styles.formGroup}>
              <label className={styles.formLabel}>Nombre *</label>
              <input required className={styles.formInput} placeholder="Juego de sábanas"
                value={form.name} onChange={e => setF('name', e.target.value)} />
            </div>
            <div className={styles.formGroup}>
              <label className={styles.formLabel}>Precio estimado</label>
              <input className={styles.formInput} placeholder="$30.000 – $50.000"
                value={form.price_range} onChange={e => setF('price_range', e.target.value)} />
            </div>
            <div className={`${styles.formGroup} ${styles.formGroupFull}`}>
              <label className={styles.formLabel}>Descripción</label>
              <input className={styles.formInput} placeholder="King size, 300 hilos, color blanco"
                value={form.description} onChange={e => setF('description', e.target.value)} />
            </div>
            <div className={`${styles.formGroup} ${styles.formGroupFull}`}>
              <label className={styles.formLabel}>URL de imagen (opcional)</label>
              <input type="url" className={styles.formInput} placeholder="https://..."
                value={form.image_url} onChange={e => setF('image_url', e.target.value)} />
            </div>
            <div className={`${styles.formGroup} ${styles.formGroupFull}`}>
              <label className={styles.formLabel}>Enlace para comprar (opcional)</label>
              <input type="url" className={styles.formInput} placeholder="https://tienda.com/producto"
                value={form.store_url} onChange={e => setF('store_url', e.target.value)} />
            </div>
          </div>
          <div className={styles.formActions}>
            <button type="button" className={styles.btnGhost} onClick={() => setShowForm(false)}>Cancelar</button>
            <button type="submit" className={styles.btnPrimary} disabled={saving}>
              {saving ? 'Guardando...' : 'Agregar regalo'}
            </button>
          </div>
        </form>
      )}

      {/* Grid de regalos */}
      {gifts.length === 0 ? (
        <div className={styles.empty}>Todavía no hay regalos en la lista. ¡Agregá el primero!</div>
      ) : (
        <div className={styles.giftsGrid}>
          {gifts.map(gift => (
            <div key={gift.id} className={`${styles.giftCard} ${STATUS_CLASS[gift.status]}`}>
              {gift.image_url && (
                <div className={styles.giftImg}>
                  <img src={gift.image_url} alt={gift.name} />
                </div>
              )}
              <div className={styles.giftBody}>
                <span className={styles.giftStatusBadge}>{STATUS_LABEL[gift.status]}</span>
                <h3 className={styles.giftName}>{gift.name}</h3>
                {gift.description && <p className={styles.giftDesc}>{gift.description}</p>}
                {gift.price_range && <p className={styles.giftPrice}>{gift.price_range}</p>}
                {httpUrl(gift.store_url) && <a href={httpUrl(gift.store_url)} target="_blank" rel="noreferrer" className={styles.downloadLink}>Ver en tienda ↗</a>}
                {gift.reserved_by && <p className={styles.giftReservedBy}>Reservado por: <strong>{gift.reserved_by}</strong></p>}
                {gift.delivered_at && (
                  <p className={styles.giftDeliveredDate}>
                    Entregado el {new Date(gift.delivered_at).toLocaleDateString('es-AR')}
                  </p>
                )}
                <div className={styles.giftActions}>
                  {gift.status === 'reserved' && (
                    <button className={styles.btnSmallGreen} onClick={() => markDelivered(gift.id)} disabled={updating === gift.id}>
                      Marcar entregado ✓
                    </button>
                  )}
                  {gift.status === 'available' && (
                    <button className={styles.deleteBtnSmall} onClick={() => deleteGift(gift.id, gift.status)}>
                      Eliminar
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
