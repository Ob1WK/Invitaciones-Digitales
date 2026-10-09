'use client'
import { useState, useRef, useEffect } from 'react'
import Link from 'next/link'
import type { EventRecord } from '@/lib/data'
import { FIELDS } from '@/lib/invitation'
import { OPENINGS, THEMES } from '@/lib/catalog'
import Invitation from '@/app/inv/Invitation'
import s from '../dashboard.module.css'
export default function Editor({ event, plan }: { event: EventRecord; plan: string }) {
  const [form, setForm] = useState({ ...event, event_date: event.event_date?.slice(0,10) ?? '', venue: event.venue ?? '', primary_color: event.primary_color ?? THEMES.find(t => t.id === event.template_id)?.color ?? '#647648', secondary_color: event.secondary_color ?? '#9a7070' })
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const [dirty, setDirty] = useState(false)
  const revision = useRef(0)
  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => { if (dirty) { e.preventDefault(); e.returnValue = '' } }
    window.addEventListener('beforeunload', warn); return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])
  function change(key: string, value: string) { revision.current++; setDirty(true); setForm(f => ({ ...f, [key]: value })); setMessage('') }
  function changeContent(key: string, value: string) { revision.current++; setDirty(true); setForm(f => ({ ...f, content: { ...f.content, [key]: value } })); setMessage('') }
  async function save(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setMessage('')
    const savedRevision = revision.current
    try {
      const res = await fetch('/api/dashboard/invitation', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(form) })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error)
      if (savedRevision === revision.current) setDirty(false)
      setMessage('✓ Cambios guardados. Tu enlace público ya está actualizado.')
    } catch (err) { setMessage(err instanceof Error ? err.message : 'No pudimos conectar. Tus cambios siguen en el formulario.') }
    finally { setBusy(false) }
  }
  return <div className={s.page}>
    <Link href="/dashboard" className={s.btnGhost} onClick={e => { if (dirty && !confirm('Tenés cambios sin guardar. ¿Querés salir?')) e.preventDefault() }}>← Volver a mi panel</Link>
    <h1 className={s.pageTitle}>Editá tu invitación</h1><p className={s.pageSubtitle}>La vista previa cambia mientras editás. Guardá para actualizar lo que ven tus invitados.</p>
    <div className={s.editorGrid}><form className={s.formCard} onSubmit={save}>
      <label className={s.formLabel}>Nombres / nombre del evento<input className={s.formInput} value={form.event_name} onChange={e => change('event_name',e.target.value)} required maxLength={160} /></label>
      <label className={s.formLabel}>Fecha<input className={s.formInput} type="date" value={form.event_date} onChange={e => change('event_date',e.target.value)} required /></label>
      <label className={s.formLabel}>Lugar<input className={s.formInput} value={form.venue} onChange={e => change('venue',e.target.value)} maxLength={300} /></label>
      <label className={s.formLabel}>Tema<select className={s.formSelect} value={form.template_id ?? 'boho'} onChange={e => change('template_id',e.target.value)}>{THEMES.map(t => <option value={t.id} key={t.id}>{t.name}</option>)}</select></label>
      <label className={s.formLabel}>Apertura animada<select className={s.formSelect} value={form.content.opening_style ?? 'envelope'} onChange={e => changeContent('opening_style',e.target.value)}>{OPENINGS.map(item => <option value={item.id} key={item.id}>{item.name}</option>)}</select><small className={s.formHint}>Podés reproducirla en la vista previa de la derecha.</small></label>
      <label className={s.formLabel}>Color principal<input type="color" value={form.primary_color} onChange={e => change('primary_color',e.target.value)} /></label>
      <label className={s.formLabel}>Color secundario<input type="color" value={form.secondary_color} onChange={e => change('secondary_color',e.target.value)} /></label>
      {plan !== 'whatsapp' && <label className={s.formLabel}>Capacidad máxima (opcional)<input className={s.formInput} type="number" min="1" value={form.max_capacity ?? ''} onChange={e => change('max_capacity',e.target.value)} /></label>}
      {FIELDS.map(([key,label,type]) => <label className={s.formLabel} key={key}>{label}
        {type === 'textarea' ? <textarea className={s.formInput} maxLength={2000} value={form.content[key] ?? ''} onChange={e => changeContent(key,e.target.value)} /> :
          <input className={s.formInput} type={type} maxLength={2000} value={form.content[key] ?? ''} onChange={e => changeContent(key,e.target.value)} />}
      </label>)}
      {message && <p role="status">{message}</p>}<button className={s.btnPrimary} disabled={busy}>{busy ? 'Guardando…' : 'Guardar cambios'}</button>
      <a href={'/inv/' + event.slug} target="_blank" rel="noreferrer" className={s.btnGhost}>Ver invitación publicada ↗</a>
    </form><div><p className={s.pageSubtitle}>Vista previa · {dirty ? 'Cambios sin guardar' : 'Guardada'}</p><Invitation event={{ ...form, plan_id: plan }} preview /></div></div>
  </div>
}
