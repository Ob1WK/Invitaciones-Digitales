'use client'

import { useDeferredValue, useRef, useState } from 'react'
import { request } from '@/lib/request'
import { confirmAction, toast } from '@/lib/toast'
import Icon from '@/components/ui/Icon'
import { parseGuestLine, parseGuestList, type ParsedGuest } from '@/lib/guest-list'
import { guestCode } from '@/lib/slug'
import s from '@/components/panel/panel.module.css'

type Status = 'pending' | 'confirmed' | 'declined'
type Guest = {
  id: string; event_id: string; name: string; phone: string | null
  rsvp_status: Status
  party_size: number; responded_at: string | null; notes: string | null; created_at: string
  invited_count: number | null
  // Seguimiento (llegan con la actualización de base de datos 004).
  first_viewed_at?: string | null; view_count?: number; sent_at?: string | null; reminded_at?: string | null
}

const STATUS: Record<Status, { label: string; tone: string }> = {
  confirmed: { label: 'Asiste', tone: 'green' },
  pending: { label: 'Sin respuesta', tone: 'amber' },
  declined: { label: 'No asiste', tone: 'red' },
}
const FILTERS = [['all', 'Todos'], ['confirmed', 'Asisten'], ['pending', 'Sin respuesta'], ['declined', 'No asisten'], ['unsent', 'Sin enviar'], ['unseen', 'Enviadas sin abrir']] as const
type Filter = typeof FILTERS[number][0]

// Seguimiento de la invitación personal: enviada, abierta, recordada.
const shortDay = (iso: string) => new Date(iso).toLocaleDateString('es-AR', { day: 'numeric', month: 'short' })
function followUp(g: Guest) {
  if (g.first_viewed_at) return `Abrió su invitación el ${shortDay(g.first_viewed_at)}${g.view_count && g.view_count > 1 ? ` · ${g.view_count} veces` : ''}`
  if (g.reminded_at) return `Recordada el ${shortDay(g.reminded_at)} · todavía no la abrió`
  if (g.sent_at) return `Enviada el ${shortDay(g.sent_at)} · todavía no la abrió`
  return null
}

// La librería de Excel es pesada: se descarga solo cuando hace falta.
const loadXlsx = () => import('@/lib/vendor/xlsx.mjs')

const norm = (value: string) => value.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim()
const NAME_KEYS = ['nombre', 'nombres', 'name', 'invitado', 'invitados']
const COUNT_KEYS = ['personas', 'cantidad', 'lugares', 'cupos', 'pases', 'invitados por invitacion', 'personas invitadas']
const PHONE_KEYS = ['telefono', 'tel', 'celular', 'whatsapp', 'phone']

export default function GuestsClient({ initialGuests, eventId, slug, eventName, maxCapacity }: {
  initialGuests: Guest[]; eventId: string; slug: string; eventName: string; maxCapacity: number | null
}) {
  const [guests, setGuests] = useState<Guest[]>(initialGuests)
  const [showForm, setShowForm] = useState(false)
  const [newName, setNewName] = useState('')
  const [newPhone, setNewPhone] = useState('')
  const [newCount, setNewCount] = useState('')
  const [showPaste, setShowPaste] = useState(false)
  const [pasteText, setPasteText] = useState('')
  const [saving, setSaving] = useState(false)
  const [importing, setImporting] = useState(false)
  const [updating, setUpdating] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState<Filter>('all')
  const query = useDeferredValue(search.trim().toLowerCase())
  const fileRef = useRef<HTMLInputElement>(null)
  const nameRef = useRef<HTMLInputElement>(null)

  const people = guests.filter(g => g.rsvp_status === 'confirmed').reduce((total, g) => total + (g.party_size || 1), 0)
  const counts = { all: guests.length, confirmed: 0, pending: 0, declined: 0, unsent: 0, unseen: 0 }
  for (const g of guests) {
    counts[g.rsvp_status]++
    if (g.rsvp_status === 'pending' && !g.sent_at && !g.first_viewed_at) counts.unsent++
    if (g.rsvp_status === 'pending' && g.sent_at && !g.first_viewed_at) counts.unseen++
  }
  const opened = guests.filter(g => g.first_viewed_at).length
  const matches = (g: Guest) => filter === 'all' || filter === g.rsvp_status
    || (filter === 'unsent' && g.rsvp_status === 'pending' && !g.sent_at && !g.first_viewed_at)
    || (filter === 'unseen' && g.rsvp_status === 'pending' && !!g.sent_at && !g.first_viewed_at)
  const filtered = guests.filter(g => matches(g) && (!query || g.name.toLowerCase().includes(query) || g.phone?.includes(query)))

  async function addGuest(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    const res = await request('/api/guests', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ event_id: eventId, name: newName, phone: newPhone || null, invited_count: newCount ? Number(newCount) : null }),
    })
    const data = await res.json().catch(() => null)
    if (res.ok && data?.guest) {
      setGuests(g => [...g, data.guest])
      toast(`${newName.trim()} se agregó a la lista.`, 'success')
      setNewName(''); setNewPhone(''); setNewCount('')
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

  // Carga una lista ya interpretada en el servidor.
  async function importList(list: ParsedGuest[]) {
    if (list.length === 0) { toast('No encontramos invitados. Escribí un nombre por línea o usá la plantilla de Excel.', 'error'); return false }
    if (list.length > 500) { toast('Podés importar hasta 500 invitados por vez.', 'error'); return false }
    setImporting(true)
    try {
      const res = await request('/api/guests/import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ event_id: eventId, guests: list }),
      })
      const data = await res.json().catch(() => null)
      if (res.ok && data?.guests) {
        setGuests(g => [...g, ...data.guests])
        toast(`Se cargaron ${data.guests.length} invitados.`, 'success')
        return true
      }
      return false
    } finally { setImporting(false) }
  }

  // Excel con columnas (Nombre, Personas, Teléfono) o con los nombres en la primera columna.
  function sheetToGuests(XLSX: Awaited<ReturnType<typeof loadXlsx>>, wb: import('@/lib/vendor/xlsx.mjs').WorkBook): ParsedGuest[] {
    const sheet = wb.Sheets[wb.SheetNames[0]]
    const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: '' })
    const keys = rows[0] ? Object.keys(rows[0]) : []
    const nameKey = keys.find(k => NAME_KEYS.includes(norm(k)))
    if (nameKey) {
      const countKey = keys.find(k => COUNT_KEYS.includes(norm(k)))
      const phoneKey = keys.find(k => PHONE_KEYS.includes(norm(k)))
      return rows.map(row => {
        const base = parseGuestLine(String(row[nameKey] ?? ''))
        if (!base) return null
        const count = countKey ? Number(row[countKey]) : NaN
        return { ...base, invited_count: Number.isInteger(count) && count >= 1 && count <= 20 ? count : base.invited_count, phone: (phoneKey ? String(row[phoneKey] ?? '').trim() : '') || base.phone }
      }).filter((guest): guest is ParsedGuest => guest !== null)
    }
    // Sin encabezados reconocibles: columna A = nombre, B = personas (opcional), C = teléfono (opcional).
    const grid = XLSX.utils.sheet_to_json<unknown[]>(sheet, { header: 1, defval: '' })
    return grid.map(row => {
      const base = parseGuestLine(String(row[0] ?? ''))
      if (!base) return null
      const count = Number(row[1])
      return { ...base, invited_count: Number.isInteger(count) && count >= 1 && count <= 20 ? count : base.invited_count, phone: String(row[2] ?? '').trim() || base.phone }
    }).filter((guest): guest is ParsedGuest => guest !== null)
  }

  async function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setImporting(true)
    try {
      const buffer = await file.arrayBuffer()
      let list: ParsedGuest[]
      if (/\.txt$/i.test(file.name) || file.type === 'text/plain') {
        let text = new TextDecoder('utf-8').decode(buffer)
        // Un TXT guardado como "ANSI" (Bloc de notas antiguo) rompe las tildes: se vuelve a leer como Windows-1252.
        if (text.includes('\uFFFD')) text = new TextDecoder('windows-1252').decode(buffer)
        list = parseGuestList(text)
      } else {
        const XLSX = await loadXlsx()
        list = sheetToGuests(XLSX, XLSX.read(buffer, { type: 'array' }))
      }
      setImporting(false)
      await importList(list)
    } catch {
      toast('No pudimos leer el archivo. Usá un Excel (.xlsx o .xls), un CSV o un TXT con un invitado por línea.', 'error')
    } finally { setImporting(false) }
  }

  async function importPasted(e: React.FormEvent) {
    e.preventDefault()
    if (await importList(parseGuestList(pasteText))) { setPasteText(''); setShowPaste(false) }
  }

  // Enlace personal: abre la invitación con el nombre del invitado y la cantidad de personas.
  const inviteLink = (guest: Guest) => `${window.location.origin}/${slug}/${guestCode(guest)}`

  async function copyLink(guest: Guest) {
    try { await navigator.clipboard.writeText(inviteLink(guest)); toast(`Enlace de ${guest.name} copiado.`, 'success') }
    catch { toast('No pudimos copiar el enlace. Abrí la invitación y copiá la dirección.', 'error') }
  }

  // Primer envío o recordatorio (si ya se envió y sigue sin responder).
  const isReminder = (guest: Guest) => !!guest.sent_at && guest.rsvp_status === 'pending'
  function whatsappLink(guest: Guest) {
    const digits = (guest.phone ?? '').replace(/\D/g, '')
    if (digits.length < 8) return null
    const text = isReminder(guest)
      ? `Hola ${guest.name}! Te escribimos para recordarte que todavía no confirmaste tu asistencia a ${eventName}. Con tu invitación lo hacés en un toque: ${inviteLink(guest)}`
      : `Hola ${guest.name}! Te invitamos a ${eventName}. Abrí tu invitación acá: ${inviteLink(guest)}`
    return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`
  }

  // Se registra el envío al tocar el botón, para saber a quién ya se le mandó y a quién hay que recordarle.
  function markSent(guest: Guest) {
    const mark = isReminder(guest) ? 'reminded' : 'sent'
    const now = new Date().toISOString()
    setGuests(list => list.map(item => item.id === guest.id ? { ...item, sent_at: item.sent_at ?? now, ...(mark === 'reminded' ? { reminded_at: now } : {}) } : item))
    void fetch(`/api/guests/${guest.id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ mark }) }).catch(() => {})
  }

  async function updateInvited(id: string, value: string) {
    setUpdating(id)
    const invited_count = value === '' ? null : Number(value)
    const res = await request(`/api/guests/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ invited_count }),
    })
    if (res.ok) setGuests(g => g.map(guest => guest.id === id ? { ...guest, invited_count } : guest))
    setUpdating(null)
  }

  async function downloadSheet(kind: 'template' | 'export') {
    const XLSX = await loadXlsx()
    const rows = kind === 'template'
      ? [{ Nombre: 'Nazarena y Gabriel', Personas: 2, Teléfono: '5491122334455' }, { Nombre: 'Familia Gómez', Personas: 4, Teléfono: '' }, { Nombre: 'Tía Marta', Personas: 1, Teléfono: '' }]
      : guests.map(g => ({ Nombre: g.name, Teléfono: g.phone ?? '', 'Personas invitadas': g.invited_count ?? '', Estado: STATUS[g.rsvp_status].label, Asisten: g.rsvp_status === 'confirmed' ? g.party_size || 1 : 0, Mensaje: g.notes ?? '', Respondió: g.responded_at ? new Date(g.responded_at).toLocaleDateString('es-AR') : '', 'Enlace de invitación': inviteLink(g), 'Abrió su invitación': g.first_viewed_at ? new Date(g.first_viewed_at).toLocaleDateString('es-AR') : '' }))
    const sheet = XLSX.utils.json_to_sheet(rows)
    sheet['!cols'] = kind === 'template' ? [{ wch: 28 }, { wch: 10 }, { wch: 18 }] : [{ wch: 28 }, { wch: 18 }, { wch: 18 }, { wch: 14 }, { wch: 9 }, { wch: 40 }, { wch: 12 }, { wch: 60 }, { wch: 16 }]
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
        {guests.length > 0 && <div className={s.stat}><span className={s.statLabel}>Abrieron su invitación</span><span className={s.statValue}>{opened}</span><span className={s.statHint}>de {guests.length} invitados</span></div>}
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
              {importing ? <span className={s.spinner} /> : <Icon name="upload" size={15} />}Importar Excel o TXT
            </button>
            <input ref={fileRef} type="file" accept=".xlsx,.xls,.csv,.txt,text/plain" hidden onChange={handleFile} />
            <button type="button" className={`${s.btnGhost} ${s.sm}`} onClick={() => setShowPaste(v => !v)} aria-expanded={showPaste}><Icon name="edit" size={15} />Pegar lista</button>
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
            <label className={s.field} style={{ flex: '1 1 140px' }}><span className={s.label}>Personas <em>· opcional</em></span>
              <select className={s.select} value={newCount} onChange={e => setNewCount(e.target.value)}>
                <option value="">Sin límite</option>
                {Array.from({ length: 20 }, (_, i) => i + 1).map(n => <option key={n} value={n}>{n} {n === 1 ? 'persona' : 'personas'}</option>)}
              </select>
            </label>
            <button type="submit" className={s.btnPrimary} disabled={saving}>{saving ? <span className={s.spinner} /> : <Icon name="check" size={15} />}Guardar</button>
          </form>
        )}

        {showPaste && (
          <form onSubmit={importPasted} className={s.formNotice} style={{ marginBottom: 16, display: 'grid', gap: 12, background: 'var(--cream)' }}>
            <label className={s.field}><span className={s.label}>Lista de invitados <em>· un invitado por línea</em></span>
              <textarea className={s.input} rows={8} value={pasteText} onChange={e => setPasteText(e.target.value)} placeholder={'Nazarena y Gabriel, 2\nFamilia Gómez, 4\nTía Marta'} style={{ resize: 'vertical', minHeight: 140 }} />
              <span className={s.hint}>Después del nombre podés indicar cuántas personas incluye la invitación (“, 2”, “x2” o “(2)”) y un teléfono. Si no lo indicás, la invitación queda abierta, sin límite de personas.</span>
            </label>
            <div className={s.toolbarGroup}>
              <button type="submit" className={s.btnPrimary} disabled={importing || !parseGuestList(pasteText).length}>{importing ? <span className={s.spinner} /> : <Icon name="check" size={15} />}Cargar {parseGuestList(pasteText).length || ''} invitados</button>
              <button type="button" className={s.btnGhost} onClick={() => { setShowPaste(false); setPasteText('') }}>Cancelar</button>
            </div>
          </form>
        )}

        <div className={s.chips} role="group" aria-label="Filtrar por estado" style={{ marginBottom: 14 }}>
          {FILTERS.map(([id, label]) => <button key={id} type="button" className={s.chip} aria-pressed={filter === id} onClick={() => setFilter(id)}>{label} <b>{counts[id]}</b></button>)}
        </div>

        {guests.length === 0 ? (
          <div className={s.empty}>
            <span className={s.emptyIcon}><Icon name="users" size={26} /></span>
            <h3>Tu lista está vacía</h3>
            <p>Las confirmaciones de tu invitación aparecen acá solas. Si querés, también podés cargar tu lista (Excel, TXT o pegándola) y mandar a cada invitado su enlace personal. Es opcional.</p>
            <button type="button" className={`${s.btnSoft} ${s.sm}`} onClick={() => downloadSheet('template')}><Icon name="download" size={15} />Descargar plantilla de Excel</button>
          </div>
        ) : filtered.length === 0 ? (
          <div className={s.empty}><span className={s.emptyIcon}><Icon name="search" size={24} /></span><h3>Sin resultados</h3><p>No hay invitados que coincidan con la búsqueda o el filtro.</p>
            <button type="button" className={`${s.btnGhost} ${s.sm}`} onClick={() => { setSearch(''); setFilter('all') }}>Limpiar filtros</button></div>
        ) : (
          <div className={s.tableWrap}>
            <table className={`${s.table} ${s.stack}`}>
              <thead><tr><th>Invitado</th><th>Invitación para</th><th>Asisten</th><th>Estado</th><th>Respondió</th><th><span className="sr-only">Acciones</span></th></tr></thead>
              <tbody>
                {filtered.map(g => (
                  <tr key={g.id}>
                    <td className={s.primaryCell}>{g.name}
                      {g.phone && <span className={s.cellSub}>{g.phone}</span>}
                      {followUp(g) && <span className={s.cellSub}>{followUp(g)}</span>}
                      {g.notes && <span className={s.cellSub} title={g.notes}>“{g.notes.length > 90 ? g.notes.slice(0, 90) + '…' : g.notes}”</span>}
                    </td>
                    <td data-label="Invitación:">
                      <select className={s.statusSelect} value={g.invited_count ?? ''} disabled={updating === g.id}
                        onChange={e => updateInvited(g.id, e.target.value)} aria-label={`Personas que incluye la invitación de ${g.name}`}>
                        <option value="">Sin límite</option>
                        {Array.from({ length: 20 }, (_, i) => i + 1).map(n => <option key={n} value={n}>{n} {n === 1 ? 'persona' : 'personas'}</option>)}
                      </select>
                    </td>
                    <td className={s.num} data-label="Asisten:">{g.rsvp_status === 'confirmed' ? g.party_size || 1 : '—'}</td>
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
                      <button type="button" className={s.iconBtn} onClick={() => copyLink(g)} aria-label={`Copiar el enlace de ${g.name}`} title="Copiar enlace personal"><Icon name="link" size={16} /></button>
                      {whatsappLink(g) && <a className={s.iconBtn} href={whatsappLink(g)!} target="_blank" rel="noreferrer" onClick={() => markSent(g)} aria-label={`${isReminder(g) ? 'Recordar a' : 'Enviar la invitación a'} ${g.name} por WhatsApp`} title={isReminder(g) ? 'Recordar por WhatsApp' : 'Enviar por WhatsApp'}><Icon name="message" size={16} /></a>}
                      <a className={s.iconBtn} href={`/${slug}/${guestCode(g)}`} target="_blank" rel="noreferrer" aria-label={`Ver la invitación de ${g.name}`} title="Ver su invitación"><Icon name="eye" size={16} /></a>
                      <button type="button" className={s.iconBtn} data-tone="danger" onClick={() => deleteGuest(g)} disabled={updating === g.id} aria-label={`Eliminar a ${g.name}`} title="Eliminar"><Icon name="trash" size={16} /></button>
                    </div></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {guests.length > 0 && <p className={s.hint} style={{ marginTop: 14 }}>Para importar, usá un Excel con las columnas <strong>Nombre</strong>, <strong>Personas</strong> y <strong>Teléfono</strong>, o un TXT con un invitado por línea. Cada invitado tiene su enlace personal (botón de enlace) y es opcional usarlo. <button type="button" onClick={() => downloadSheet('template')} style={{ border: 0, background: 'none', color: 'var(--gold-ink)', textDecoration: 'underline', cursor: 'pointer', font: 'inherit' }}>Descargar plantilla</button></p>}
      </section>
    </>
  )
}
