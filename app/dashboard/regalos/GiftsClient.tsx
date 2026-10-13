'use client'

import { useRef, useState } from 'react'
import { request } from '@/lib/request'
import { confirmAction, toast } from '@/lib/toast'
import { httpUrl } from '@/lib/catalog'
import Icon from '@/components/ui/Icon'
import s from '@/components/panel/panel.module.css'

type Status = 'available' | 'reserved' | 'delivered'
type Gift = {
  id: string; event_id: string; name: string; description: string | null
  image_url: string | null; store_url: string | null; price_range: string | null
  status: Status
  reserved_by: string | null; delivered_at: string | null; created_at: string
}

const STATUS: Record<Status, { label: string; tone: string }> = {
  available: { label: 'Disponible', tone: 'gold' },
  reserved: { label: 'Reservado', tone: 'amber' },
  delivered: { label: 'Entregado', tone: 'green' },
}
const EMPTY = { name: '', description: '', price_range: '', image_url: '', store_url: '' }
const FILTERS = [['all', 'Todos'], ['available', 'Disponibles'], ['reserved', 'Reservados'], ['delivered', 'Entregados']] as const

export default function GiftsClient({ initialGifts, eventId }: { initialGifts: Gift[]; eventId: string }) {
  const [gifts, setGifts] = useState<Gift[]>(initialGifts)
  const [showForm, setShowForm] = useState(false)
  const [saving, setSaving] = useState(false)
  const [updating, setUpdating] = useState<string | null>(null)
  const [filter, setFilter] = useState<'all' | Status>('all')
  const [form, setForm] = useState(EMPTY)
  const nameRef = useRef<HTMLInputElement>(null)

  const set = (k: keyof typeof EMPTY, v: string) => setForm(f => ({ ...f, [k]: v }))
  const counts = { all: gifts.length, available: 0, reserved: 0, delivered: 0 }
  for (const g of gifts) counts[g.status]++
  const visible = gifts.filter(g => filter === 'all' || g.status === filter)

  async function addGift(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    const res = await request('/api/gifts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ event_id: eventId, ...form }),
    })
    const data = await res.json().catch(() => null)
    if (res.ok && data?.gift) {
      setGifts(g => [...g, data.gift])
      toast(`“${form.name.trim()}” se sumó a la lista.`, 'success')
      setForm(EMPTY)
      nameRef.current?.focus()
    }
    setSaving(false)
  }

  async function markDelivered(gift: Gift) {
    if (!await confirmAction({ title: '¿Marcar como entregado?', message: `“${gift.name}”${gift.reserved_by ? ` — reservado por ${gift.reserved_by}` : ''}.`, confirmLabel: 'Sí, ya lo recibí' })) return
    setUpdating(gift.id)
    const res = await request(`/api/gifts/${gift.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'delivered' }),
    })
    if (res.ok) setGifts(g => g.map(item => item.id === gift.id ? { ...item, status: 'delivered', delivered_at: new Date().toISOString() } : item))
    setUpdating(null)
  }

  async function deleteGift(gift: Gift) {
    if (!await confirmAction({ title: `¿Eliminar “${gift.name}”?`, message: 'Deja de mostrarse en tu invitación.', confirmLabel: 'Eliminar', tone: 'danger' })) return
    setUpdating(gift.id)
    const res = await request(`/api/gifts/${gift.id}`, { method: 'DELETE' })
    if (res.ok) { setGifts(g => g.filter(item => item.id !== gift.id)); toast('Regalo eliminado.', 'success') }
    setUpdating(null)
  }

  const preview = httpUrl(form.image_url)

  return (
    <>
      <div className={s.toolbar}>
        <div className={s.chips} role="group" aria-label="Filtrar regalos">
          {FILTERS.map(([id, label]) => <button key={id} type="button" className={s.chip} aria-pressed={filter === id} onClick={() => setFilter(id)}>{label} <b>{counts[id]}</b></button>)}
        </div>
        <button type="button" className={s.btnPrimary} onClick={() => { setShowForm(v => !v); requestAnimationFrame(() => nameRef.current?.focus()) }} aria-expanded={showForm}>
          <Icon name={showForm ? 'close' : 'plus'} size={16} />{showForm ? 'Cerrar' : 'Agregar regalo'}
        </button>
      </div>

      {showForm && (
        <form onSubmit={addGift} className={s.card}>
          <div className={s.cardHeader}><div><h2 className={s.cardTitle}>Nuevo regalo</h2><p className={s.cardDesc}>Aparece al instante en la lista de tu invitación.</p></div></div>
          <div className={s.form}>
            <div className={s.fieldRow}>
              <label className={s.field}><span className={s.label}>Nombre</span>
                <input ref={nameRef} required maxLength={120} className={s.input} placeholder="Juego de sábanas" value={form.name} onChange={e => set('name', e.target.value)} />
              </label>
              <label className={s.field}><span className={s.label}>Precio estimado <em>· opcional</em></span>
                <input className={s.input} maxLength={120} placeholder="$30.000 – $50.000" value={form.price_range} onChange={e => set('price_range', e.target.value)} />
              </label>
            </div>
            <label className={s.field}><span className={s.label}>Descripción <em>· opcional</em></span>
              <input className={s.input} maxLength={500} placeholder="King size, 300 hilos, color blanco" value={form.description} onChange={e => set('description', e.target.value)} />
            </label>
            <div className={s.fieldRow}>
              <label className={s.field}><span className={s.label}>Imagen <em>· opcional</em></span>
                <input type="url" className={s.input} placeholder="https://…/foto.jpg" value={form.image_url} onChange={e => set('image_url', e.target.value)} />
              </label>
              <label className={s.field}><span className={s.label}>Enlace a la tienda <em>· opcional</em></span>
                <input type="url" className={s.input} placeholder="https://tienda.com/producto" value={form.store_url} onChange={e => set('store_url', e.target.value)} />
              </label>
            </div>
            {preview && <div role="img" aria-label="Vista de la imagen" style={{ height: 140, borderRadius: 12, background: `center / cover no-repeat url(${JSON.stringify(preview)}), var(--cream-2)` }} />}
            <div className={s.formActions}>
              <button type="button" className={s.btnGhost} onClick={() => { setShowForm(false); setForm(EMPTY) }}>Cancelar</button>
              <button type="submit" className={s.btnPrimary} disabled={saving}>{saving ? <><span className={s.spinner} />Guardando…</> : 'Agregar a la lista'}</button>
            </div>
          </div>
        </form>
      )}

      {gifts.length === 0 ? (
        <div className={s.empty}>
          <span className={s.emptyIcon}><Icon name="gift" size={26} /></span>
          <h3>Armá tu lista de regalos</h3>
          <p>Agregá lo que te gustaría recibir. Tus invitados lo reservan desde la invitación y cada regalo se reserva una sola vez.</p>
          {!showForm && <button type="button" className={`${s.btnSoft} ${s.sm}`} onClick={() => { setShowForm(true); requestAnimationFrame(() => nameRef.current?.focus()) }}><Icon name="plus" size={15} />Agregar el primero</button>}
        </div>
      ) : visible.length === 0 ? (
        <div className={s.empty}><h3>No hay regalos en este estado</h3><button type="button" className={`${s.btnGhost} ${s.sm}`} onClick={() => setFilter('all')}>Ver todos</button></div>
      ) : (
        <div className={s.giftGrid}>
          {visible.map(gift => (
            <article key={gift.id} className={s.giftCard} data-status={gift.status}>
              <div className={s.giftImage}>
                {httpUrl(gift.image_url) ? <img src={httpUrl(gift.image_url)} alt="" loading="lazy" /> : <Icon name="gift" size={34} />}
              </div>
              <div className={s.giftBody}>
                <span className={s.badge} data-tone={STATUS[gift.status].tone} style={{ width: 'fit-content' }}>{STATUS[gift.status].label}</span>
                <h3>{gift.name}</h3>
                {gift.description && <p>{gift.description}</p>}
                {gift.price_range && <p className={s.giftPrice}>{gift.price_range}</p>}
                {gift.reserved_by && <p>Reservado por <strong style={{ color: 'var(--text)' }}>{gift.reserved_by}</strong></p>}
                {gift.delivered_at && <p>Entregado el {new Date(gift.delivered_at).toLocaleDateString('es-AR')}</p>}
              </div>
              {(httpUrl(gift.store_url) || gift.status !== 'delivered') && <div className={s.giftFooter}>
                {httpUrl(gift.store_url) ? <a href={httpUrl(gift.store_url)} target="_blank" rel="noreferrer">Ver en tienda ↗</a> : <span />}
                {gift.status === 'reserved' && <button type="button" className={`${s.btnSoft} ${s.sm}`} onClick={() => markDelivered(gift)} disabled={updating === gift.id}><Icon name="check" size={14} />Entregado</button>}
                {gift.status === 'available' && <button type="button" className={s.iconBtn} data-tone="danger" onClick={() => deleteGift(gift)} disabled={updating === gift.id} aria-label={`Eliminar ${gift.name}`} title="Eliminar"><Icon name="trash" size={16} /></button>}
              </div>}
            </article>
          ))}
        </div>
      )}
    </>
  )
}
