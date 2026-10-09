'use client'

import { request } from '@/lib/request'
import { useState, useRef } from 'react'
import * as XLSX from 'xlsx'
import styles from '../dashboard.module.css'

type Guest = {
  id: string; event_id: string; name: string; phone: string | null
  rsvp_status: 'pending' | 'confirmed' | 'declined'
  party_size: number; responded_at: string | null; notes: string | null; created_at: string
}

const STATUS_CLASS = { pending: styles.statusPending, confirmed: styles.statusConfirmed, declined: styles.statusDeclined }

export default function GuestsClient({ initialGuests, eventId, maxCapacity }: {
  initialGuests: Guest[]; eventId: string; maxCapacity: number | null
}) {
  const [guests, setGuests] = useState<Guest[]>(initialGuests)
  const [showForm, setShowForm] = useState(false)
  const [newName, setNewName] = useState('')
  const [newPhone, setNewPhone] = useState('')
  const [saving, setSaving] = useState(false)
  const [updating, setUpdating] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const fileRef = useRef<HTMLInputElement>(null)

  const confirmed = guests
    .filter(g => g.rsvp_status === 'confirmed')
    .reduce((total, guest) => total + (guest.party_size || 1), 0)
  const pending = guests.filter(g => g.rsvp_status === 'pending').length
  const declined = guests.filter(g => g.rsvp_status === 'declined').length
  const filtered = guests.filter(g => g.name.toLowerCase().includes(search.toLowerCase()) || g.phone?.includes(search))

  // ── Agregar uno ──
  async function addGuest(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    const res = await request('/api/guests', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ event_id: eventId, name: newName, phone: newPhone || null }),
    })
    const data = await res.json()
    if (res.ok && data.guest) {
      setGuests(g => [...g, data.guest])
      setNewName(''); setNewPhone(''); setShowForm(false)
    }
    setSaving(false)
  }

  // ── Cambiar RSVP ──
  async function updateRsvp(id: string, rsvp_status: string) {
    setUpdating(id)
    const res = await request(`/api/guests/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ rsvp_status }),
    })
    if (!res.ok) { setUpdating(null); return }
    setGuests(g => g.map(guest => guest.id === id
      ? { ...guest, rsvp_status: rsvp_status as Guest['rsvp_status'], responded_at: new Date().toISOString() }
      : guest
    ))
    setUpdating(null)
  }

  // ── Eliminar ──
  async function deleteGuest(id: string) {
    if (!confirm('¿Eliminar este invitado?')) return
    const res = await request(`/api/guests/${id}`, { method: 'DELETE' })
    if (res.ok) setGuests(g => g.filter(guest => guest.id !== id))
  }

  // ── Import Excel ──
  async function handleExcel(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = async (ev) => {
      const wb = XLSX.read(ev.target?.result, { type: 'binary' })
      const ws = wb.Sheets[wb.SheetNames[0]]
      const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(ws, { defval: '' })
      const toImport = rows.map(r => ({
        name: (r['Nombre'] || r['nombre'] || r['Name'] || '').toString().trim(),
        phone: (r['Teléfono'] || r['telefono'] || r['Phone'] || '').toString().trim() || null,
      })).filter(r => r.name)

      if (toImport.length === 0) { alert('No se encontraron invitados en el archivo.'); return }
      const res = await request('/api/guests/import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ event_id: eventId, guests: toImport }),
      })
      const data = await res.json()
      if (res.ok && data.guests) setGuests(g => [...g, ...data.guests])
      alert(`Se importaron ${data.guests?.length ?? 0} invitados.`)
    }
    reader.readAsBinaryString(file)
    e.target.value = ''
  }

  return (
    <div>
      {/* Resumen */}
      <div className={styles.statsRow}>
        <div className={`${styles.miniStat} ${styles.miniStatGreen}`}>Confirmados: <strong>{confirmed}</strong></div>
        <div className={`${styles.miniStat} ${styles.miniStatAmber}`}>Sin respuesta: <strong>{pending}</strong></div>
        <div className={`${styles.miniStat} ${styles.miniStatRed}`}>No asisten: <strong>{declined}</strong></div>
        {maxCapacity && (
          <div className={styles.miniStat}>Lugares libres: <strong>{Math.max(0, maxCapacity - confirmed)}</strong></div>
        )}
      </div>

      {/* Acciones */}
      <div className={styles.toolbarRow}>
        <input className={styles.searchInput} placeholder="Buscar por nombre o teléfono..."
          value={search} onChange={e => setSearch(e.target.value)} />
        <div className={styles.toolbarActions}>
          <button className={styles.btnGhost} onClick={() => fileRef.current?.click()}>
            📥 Importar Excel
          </button>
          <input ref={fileRef} type="file" accept=".xlsx,.xls" className={styles.hidden} onChange={handleExcel} />
          <button className={styles.btnPrimary} onClick={() => setShowForm(v => !v)}>
            + Agregar invitado
          </button>
        </div>
      </div>

      {/* Form agregar */}
      {showForm && (
        <form onSubmit={addGuest} className={styles.inlineForm}>
          <input required className={styles.formInput} placeholder="Nombre completo *"
            value={newName} onChange={e => setNewName(e.target.value)} />
          <input className={styles.formInput} placeholder="Teléfono (opcional)"
            value={newPhone} onChange={e => setNewPhone(e.target.value)} />
          <button type="submit" className={styles.btnPrimary} disabled={saving}>
            {saving ? 'Guardando...' : 'Guardar'}
          </button>
          <button type="button" className={styles.btnGhost} onClick={() => setShowForm(false)}>Cancelar</button>
        </form>
      )}

      {/* Hint Excel */}
      <p className={styles.excelHint}>
        💡 El Excel debe tener columnas <strong>Nombre</strong> y <strong>Teléfono</strong> (opcional).
        <a href="/plantilla-invitados.xlsx" download className={styles.downloadLink}> Descargar plantilla</a>
      </p>

      {/* Tabla */}
      {filtered.length === 0 ? (
        <div className={styles.empty}>
          {search ? 'No se encontraron invitados con ese criterio.' : 'Todavía no hay invitados. ¡Agregá el primero!'}
        </div>
      ) : (
        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>#</th>
                <th>Nombre</th>
                <th>Personas</th>
                <th>Teléfono</th>
                <th>Estado RSVP</th>
                <th>Respondió</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((g, i) => (
                <tr key={g.id}>
                  <td className={styles.tdNum}>{i + 1}</td>
                  <td>{g.name}</td>
                  <td>{g.party_size || 1}</td>
                  <td className={styles.tdPhone}>{g.phone || '—'}</td>
                  <td>
                    <select
                      className={`${styles.rsvpSelect} ${STATUS_CLASS[g.rsvp_status]}`}
                      value={g.rsvp_status}
                      disabled={updating === g.id}
                      onChange={e => updateRsvp(g.id, e.target.value)}
                    >
                      <option value="pending">Sin respuesta</option>
                      <option value="confirmed">Confirmado ✓</option>
                      <option value="declined">No asiste ✗</option>
                    </select>
                  </td>
                  <td className={styles.tdDate}>
                    {g.responded_at ? new Date(g.responded_at).toLocaleDateString('es-AR') : '—'}
                  </td>
                  <td>
                    <button className={styles.deleteBtnSmall} onClick={() => deleteGuest(g.id)}>✕</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
