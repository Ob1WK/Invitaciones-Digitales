'use client'

import { useDeferredValue, useRef, useState } from 'react'
import { request } from '@/lib/request'
import { confirmAction, toast } from '@/lib/toast'
import Icon from '@/components/ui/Icon'
import s from '@/components/panel/panel.module.css'

type Status = 'pending' | 'confirmed' | 'declined'
type Guest = {
  id: string; event_id: string; name: string; phone: string | null
  rsvp_status: Status
  party_size: number; responded_at: string | null; notes: string | null; created_at: string
}

const STATUS: Record<Status, { label: string; tone: string }> = {
  confirmed: { label: 'Asiste', tone: 'green' },
  pending: { label: 'Sin respuesta', tone: 'amber' },
  declined: { label: 'No asiste', tone: 'red' },
}
const FILTERS = [['all', 'Todos'], ['confirmed', 'Asisten'], ['pending', 'Sin respuesta'], ['declined', 'No asisten']] as const

// La librería de Excel es pesada: se descarga solo cuando hace falta.
const loadXlsx = () => import('xlsx')

export default function GuestsClient({ initialGuests, eventId, maxCapacity }: {
  initialGuests: Guest[]; eventId: string; maxCapacity: number | null
}) {
  const [guests, setGuests] = useState<Guest[]>(initialGuests)
  const [showForm, setShowForm] = useState(false)
  const [newName, setNewName] = useState('')
  const [newPhone, setNewPhone] = useState('')
  const [saving, setSaving] = useState(false)
  const [importing, setImporting] = useState(false)
  const [updating, setUpdating] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState<'all' | Status>('all')
  const query = useDeferredValue(search.trim().toLowerCase())
  const fileRef = useRef<HTMLInputElement>(null)
  const nameRef = useRef<HTMLInputElement>(null)

  const people = guests.filter(g => g.rsvp_status === 'confirmed').reduce((total, g) => total + (g.party_size || 1), 0)
  const counts = { all: guests.length, confirmed: 0, pending: 0, declined: 0 }
  for (const g of guests) counts[g.rsvp_status]++
  const filtered = guests.filter(g => (filter === 'all' || g.rsvp_status === filter) && (!query || g.name.toLowerCase().includes(query) || g.phone?.includes(query)))

  async function addGuest(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    const res = await request('/api/guests', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ event_id: eventId, name: newName, phone: newPhone || null }),
    })
    const data = await res.json().catch(() => null)
    if (res.ok && data?.guest) {
      setGuests(g => [...g, data.guest])
      toast(`${newName.trim()} se agregó a la lista.`, 'success')
      setNewName(''); setNewPhone('')
      nameRef.current?.focus()
    }
    setSaving(false)
  }

  async function updateRsvp(id: string, rsvp_status: Status) {
    setUpdating(id)
    const res = await request(`/api/guests/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ rsvp_status }),
    })
    if (res.ok) setGuests(g => g.map(guest => guest.id === id ? { ...guest, rsvp_status, responded_at: new Date().toISOString() } : guest))
    setUpdating(null)
  }

  async function deleteGuest(guest: Guest) {
    if (!await confirmAction({ title: `¿Eliminar a ${guest.name}?`, message: 'Se borra de la lista junto con su respuesta.', confirmLabel: 'Eliminar', tone: 'danger' })) return
    setUpdating(guest.id)
    const res = await request(`/api/guests/${guest.id}`, { method: 'DELETE' })
    if (res.ok) { setGuests(g => g.filter(item => item.id !== guest.id)); toast('Invitado eliminado.', 'success') }
    setUpdating(null)
  }

  async function handleExcel(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setImporting(true)
    try {
      const XLSX = await loadXlsx()
      const wb = XLSX.read(await file.arrayBuffer(), { type: 'array' })
      const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(wb.Sheets[wb.SheetNames[0]], { defval: '' })
      const toImport = rows.map(r => ({
        name: String(r['Nombre'] || r['nombre'] || r['Name'] || r['NOMBRE'] || '').trim(),
        phone: String(r['Teléfono'] || r['Telefono'] || r['telefono'] || r['teléfono'] || r['Phone'] || '').trim() || null,
      })).filter(r => r.name)
      if (toImport.length === 0) { toast('No encontramos invitados. Revisá que la primera fila tenga la columna “Nombre”.', 'error'); return }
      if (toImport.length > 500) { toast('Podés importar hasta 500 invitados por archivo.', 'error'); return }
      const res = await request('/api/guests/import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ event_id: eventId, guests: toImport }),
      })
      const data = await res.json().catch(() => null)
      if (res.ok && data?.guests) {
        setGuests(g => [...g, ...data.guests])
        toast(`Se importaron ${data.guests.length} invitados.`, 'success')
      }
    } catch {
      toast('No pudimos leer el archivo. Usá un Excel (.xlsx o .xls) o un CSV.', 'error')
    } finally { setImporting(false) }
  }

  async function downloadSheet(kind: 'template' | 'export') {
    const XLSX = await loadXlsx()
    const rows = kind === 'template'
      ? [{ Nombre: 'María Pérez', Teléfono: '5491122334455' }, { Nombre: 'Familia Gómez', Teléfono: '' }]
      : guests.map(g => ({ Nombre: g.name, Teléfono: g.phone ?? '', Estado: STATUS[g.rsvp_status].label, Personas: g.rsvp_status === 'confirmed' ? g.party_size || 1 : 0, Mensaje: g.notes ?? '', Respondió: g.responded_at ? new Date(g.responded_at).toLocaleDateString('es-AR') : '' }))
    const sheet = XLSX.utils.json_to_sheet(rows)
    sheet['!cols'] = kind === 'template' ? [{ wch: 28 }, { wch: 18 }] : [{ wch: 28 }, { wch: 18 }, { wch: 14 }, { wch: 10 }, { wch: 40 }, { wch: 12 }]
    const book = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(book, sheet, 'Invitados')
    XLSX.writeFile(book, kind === 'template' ? 'plantilla-invitados.xlsx' : 'invitados.xlsx')
  }

  return (
    <>
      <div className={s.stats}>
        <div className={s.stat} data-tone="green"><span className={s.statLabel}>Personas que asisten</span><span className={s.statValue}>{people}</span><span className={s.statHint}>{counts.confirmed} {counts.confirmed === 1 ? 'confirmación' : 'confirmaciones'}</span></div>
        <div className={s.stat} data-tone="amber"><span className={s.statLabel}>Sin respuesta</span><span className={s.statValue}>{counts.pending}</span></div>
        <div className={s.stat} data-tone="red"><span className={s.statLabel}>No asisten</span><span className={s.statValue}>{counts.declined}</span></div>
        {maxCapacity && <div className={s.stat}><span className={s.statLabel}>Lugares libres</span><span className={s.statValue}>{Math.max(0, maxCapacity - people)}</span><span className={s.statHint}>de {maxCapacity}</span></div>}
      </div>

      <section className={s.card} aria-label="Lista de invitados">
        <div className={s.toolbar} style={{ marginBottom: 16 }}>
          <div className={`${s.inputGroup} ${s.search}`}>
            <Icon name="search" size={16} />
            <input className={s.input} type="search" placeholder="Buscar por nombre o teléfono" aria-label="Buscar invitados" value={search} onChange={e => setSearch(e.target.value)} />
          </div>
          <div className={s.toolbarGroup}>
            <button type="button" className={`${s.btnGhost} ${s.sm}`} onClick={() => fileRef.current?.click()} disabled={importing}>
              {importing ? <span className={s.spinner} /> : <Icon name="upload" size={15} />}Importar Excel
            </button>
            <input ref={fileRef} type="file" accept=".xlsx,.xls,.csv" hidden onChange={handleExcel} />
            {guests.length > 0 && <button type="button" className={`${s.btnGhost} ${s.sm}`} onClick={() => downloadSheet('export')}><Icon name="download" size={15} />Exportar</button>}
            <button type="button" className={`${s.btnPrimary} ${s.sm}`} onClick={() => { setShowForm(v => !v); requestAnimationFrame(() => nameRef.current?.focus()) }} aria-expanded={showForm}>
              <Icon name={showForm ? 'close' : 'plus'} size={15} />{showForm ? 'Cerrar' : 'Agregar invitado'}
            </button>
          </div>
        </div>

        {showForm && (
          <form onSubmit={addGuest} className={s.formNotice} style={{ marginBottom: 16, alignItems: 'end', flexWrap: 'wrap', background: 'var(--cream)' }}>
            <label className={s.field} style={{ flex: '2 1 220px' }}><span className={s.label}>Nombre</span>
              <input ref={nameRef} required minLength={1} maxLength={120} className={s.input} placeholder="Nombre y apellido o familia" value={newName} onChange={e => setNewName(e.target.value)} />
            </label>
            <label className={s.field} style={{ flex: '1 1 160px' }}><span className={s.label}>Teléfono <em>· opcional</em></span>
              <input className={s.input} type="tel" maxLength={40} placeholder="5491122334455" value={newPhone} onChange={e => setNewPhone(e.target.value)} />
            </label>
            <button type="submit" className={s.btnPrimary} disabled={saving}>{saving ? <span className={s.spinner} /> : <Icon name="check" size={15} />}Guardar</button>
          </form>
        )}

        <div className={s.chips} role="group" aria-label="Filtrar por estado" style={{ marginBottom: 14 }}>
          {FILTERS.map(([id, label]) => <button key={id} type="button" className={s.chip} aria-pressed={filter === id} onClick={() => setFilter(id)}>{label} <b>{counts[id]}</b></button>)}
        </div>

        {guests.length === 0 ? (
          <div className={s.empty}>
            <span className={s.emptyIcon}><Icon name="users" size={26} /></span>
            <h3>Tu lista está vacía</h3>
            <p>Las confirmaciones de tu invitación aparecen acá solas. También podés cargar invitados a mano o importar un Excel.</p>
            <button type="button" className={`${s.btnSoft} ${s.sm}`} onClick={() => downloadSheet('template')}><Icon name="download" size={15} />Descargar plantilla de Excel</button>
          </div>
        ) : filtered.length === 0 ? (
          <div className={s.empty}><span className={s.emptyIcon}><Icon name="search" size={24} /></span><h3>Sin resultados</h3><p>No hay invitados que coincidan con la búsqueda o el filtro.</p>
            <button type="button" className={`${s.btnGhost} ${s.sm}`} onClick={() => { setSearch(''); setFilter('all') }}>Limpiar filtros</button></div>
        ) : (
          <div className={s.tableWrap}>
            <table className={`${s.table} ${s.stack}`}>
              <thead><tr><th>Invitado</th><th>Personas</th><th>Estado</th><th>Respondió</th><th><span className="sr-only">Acciones</span></th></tr></thead>
              <tbody>
                {filtered.map(g => (
                  <tr key={g.id}>
                    <td className={s.primaryCell}>{g.name}
                      {g.phone && <span className={s.cellSub}>{g.phone}</span>}
                      {g.notes && <span className={s.cellSub} title={g.notes}>“{g.notes.length > 90 ? g.notes.slice(0, 90) + '…' : g.notes}”</span>}
                    </td>
                    <td className={s.num} data-label="Personas:">{g.rsvp_status === 'confirmed' ? g.party_size || 1 : '—'}</td>
                    <td>
                      <select className={s.statusSelect} data-tone={STATUS[g.rsvp_status].tone} value={g.rsvp_status} disabled={updating === g.id}
                        onChange={e => updateRsvp(g.id, e.target.value as Status)} aria-label={`Estado de ${g.name}`}>
                        <option value="pending">Sin respuesta</option>
                        <option value="confirmed">Asiste</option>
                        <option value="declined">No asiste</option>
                      </select>
                    </td>
                    <td className={s.num} data-optional>{g.responded_at ? new Date(g.responded_at).toLocaleDateString('es-AR', { day: 'numeric', month: 'short' }) : '—'}</td>
                    <td><div className={s.cellActions}>
                      <button type="button" className={s.iconBtn} data-tone="danger" onClick={() => deleteGuest(g)} disabled={updating === g.id} aria-label={`Eliminar a ${g.name}`} title="Eliminar"><Icon name="trash" size={16} /></button>
                    </div></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {guests.length > 0 && <p className={s.hint} style={{ marginTop: 14 }}>Para importar, usá un Excel con las columnas <strong>Nombre</strong> y <strong>Teléfono</strong>. <button type="button" onClick={() => downloadSheet('template')} style={{ border: 0, background: 'none', color: 'var(--gold-ink)', textDecoration: 'underline', cursor: 'pointer', font: 'inherit' }}>Descargar plantilla</button></p>}
      </section>
    </>
  )
}
