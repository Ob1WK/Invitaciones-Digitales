'use client'
import { useCallback, useEffect, useRef, useState, useSyncExternalStore, useTransition } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import type { EventRecord } from '@/lib/data'
import { OPENINGS, THEMES, hasFeature } from '@/lib/catalog'
import { sendJson } from '@/lib/request'
import { slugError, slugify, typingSlug } from '@/lib/slug'
import { toast } from '@/lib/toast'
import Invitation from '@/app/inv/Invitation'
import Icon, { type IconName } from '@/components/ui/Icon'
import MediaUpload from '@/components/panel/MediaUpload'
import GalleryEditor from '@/components/panel/GalleryEditor'
import HeroBackgroundEditor from '@/components/panel/HeroBackgroundEditor'
import s from '@/components/panel/panel.module.css'

type Form = Omit<EventRecord, 'event_date' | 'venue' | 'primary_color' | 'secondary_color' | 'max_capacity'> & {
  event_date: string; venue: string; primary_color: string; secondary_color: string; max_capacity: number | string | null
}
type ContentField = { key: string; label: string; type?: 'text' | 'textarea' | 'url' | 'tel' | 'date' | 'time'; hint?: string; placeholder?: string; optional?: boolean }

const SECTIONS: { id: string; title: string; summary: string; icon: IconName }[] = [
  { id: 'basico', title: 'Datos principales', summary: 'Nombres, fecha, hora y lugar', icon: 'calendar' },
  { id: 'diseno', title: 'Diseño', summary: 'Estilo, apertura, fondo y colores', icon: 'palette' },
  { id: 'contenido', title: 'Contenido', summary: 'Mensaje, itinerario y vestimenta', icon: 'edit' },
  { id: 'confirmaciones', title: 'Confirmaciones', summary: 'Cómo responden tus invitados', icon: 'users' },
  { id: 'regalos', title: 'Mesa de regalos', summary: 'Datos para transferencias', icon: 'gift' },
  { id: 'galeria', title: 'Galería', summary: 'Varias fotos y cómo se muestran', icon: 'image' },
  { id: 'multimedia', title: 'Portada y música', summary: 'Portada, canción y álbum', icon: 'image' },
]

const CONTENT: Record<string, ContentField[]> = {
  contenido: [
    { key: 'message', label: 'Mensaje de bienvenida', type: 'textarea', placeholder: 'Queremos compartir este día tan especial con vos…', optional: true },
    { key: 'itinerary', label: 'Itinerario', type: 'textarea', hint: 'Escribí un momento por línea. Ej.: 18:00 · Ceremonia', placeholder: '18:00 · Ceremonia\n19:30 · Recepción\n21:00 · Fiesta', optional: true },
    { key: 'dress_code', label: 'Código de vestimenta', type: 'textarea', placeholder: 'Elegante sport', optional: true },
  ],
  regalos: [
    { key: 'bank_holder', label: 'Titular de la cuenta', optional: true },
    { key: 'bank_name', label: 'Banco', optional: true },
    { key: 'bank_alias', label: 'Alias', hint: 'Tus invitados podrán copiarlo con un toque.', optional: true },
    { key: 'bank_cbu', label: 'CBU / CVU', optional: true },
  ],
  multimedia: [
    { key: 'photo_url', label: 'Foto de portada', type: 'url', hint: 'Pegá el enlace directo a una imagen (https://…). Podés subirla a Google Fotos, Drive o Imgur.', placeholder: 'https://…', optional: true },
    { key: 'music_url', label: 'Música de fondo', type: 'url', hint: 'Enlace directo a un archivo MP3 o M4A. Suena cuando el invitado abre la invitación.', placeholder: 'https://…/cancion.mp3', optional: true },
    { key: 'album_url', label: 'Álbum compartido', type: 'url', hint: 'Un álbum de Google Fotos o Drive donde tus invitados suban sus fotos.', placeholder: 'https://photos.app.goo.gl/…', optional: true },
    { key: 'album_message', label: 'Indicaciones para el álbum', type: 'textarea', placeholder: 'Subí tus fotos y videos del gran día.', optional: true },
  ],
}

function normalize(event: EventRecord): Form {
  const theme = THEMES.find(t => t.id === event.template_id) ?? THEMES[2]
  return {
    ...event,
    template_id: event.template_id ?? theme.id,
    event_date: event.event_date?.slice(0, 10) ?? '',
    venue: event.venue ?? '',
    primary_color: event.primary_color ?? theme.color,
    secondary_color: event.secondary_color ?? theme.color,
    max_capacity: event.max_capacity ?? '',
    content: { opening_style: 'envelope', ...event.content },
  }
}

const noopSubscribe = () => () => {}

// Punto de partida que llega desde la galería de diseños.
function withPreset(form: Form, preset: { theme?: string; opening?: string }): Form {
  const theme = THEMES.find(item => item.id === preset.theme)
  const previous = THEMES.find(item => item.id === form.template_id)
  return {
    ...form,
    ...(theme ? {
      template_id: theme.id,
      primary_color: !previous || form.primary_color === previous.color ? theme.color : form.primary_color,
      secondary_color: !previous || form.secondary_color === previous.color ? theme.color : form.secondary_color,
    } : {}),
    content: { ...form.content, ...(preset.opening ? { opening_style: preset.opening } : {}) },
  }
}

export default function Editor({ event, plan, status, preset = {} }: { event: EventRecord; plan: string; status: string; preset?: { theme?: string; opening?: string } }) {
  const router = useRouter()
  const approved = status === 'approved'
  const host = useSyncExternalStore(noopSubscribe, () => window.location.host, () => 'invitaciones-digitales.com.ar')
  const [saved, setSaved] = useState(() => normalize(event))
  const [form, setForm] = useState(() => withPreset(saved, preset))
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [device, setDevice] = useState<'phone' | 'desktop'>('phone')
  const [, startRefresh] = useTransition()
  const formRef = useRef<HTMLFormElement>(null)
  const dirty = JSON.stringify(form) !== JSON.stringify(saved)

  // Dirección de la invitación: se valida el formato al escribir y la disponibilidad con una consulta.
  const [slugCheck, setSlugCheck] = useState<{ slug: string; available: boolean; message: string; suggestions: string[] } | null>(null)
  const slugChanged = form.slug !== saved.slug
  const slugProblem = slugChanged ? slugError(form.slug) : null
  const slugStatus: 'same' | 'invalid' | 'checking' | 'free' | 'taken' = !slugChanged ? 'same' : slugProblem ? 'invalid'
    : slugCheck?.slug !== form.slug ? 'checking' : slugCheck.available ? 'free' : 'taken'

  useEffect(() => {
    if (form.slug === saved.slug || slugError(form.slug)) return
    const controller = new AbortController()
    const slug = form.slug
    const timer = setTimeout(async () => {
      try {
        const res = await fetch('/api/dashboard/slug?slug=' + encodeURIComponent(slug), { signal: controller.signal })
        const data = await res.json()
        setSlugCheck({ slug, available: !!data.available, message: data.error ?? '', suggestions: Array.isArray(data.suggestions) ? data.suggestions : [] })
      } catch { /* sin respuesta: el servidor vuelve a validar al guardar */ }
    }, 450)
    return () => { clearTimeout(timer); controller.abort() }
  }, [form.slug, saved.slug])

  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => { if (dirty) { e.preventDefault(); e.returnValue = '' } }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])

  // Abre la sección indicada en la dirección (desde la lista de pasos del panel).
  useEffect(() => {
    const id = window.location.hash.slice(1)
    const target = id && document.getElementById(id)
    if (target instanceof HTMLDetailsElement) { target.open = true; target.scrollIntoView({ block: 'start' }) }
  }, [])

  const set = (key: keyof Form, value: string) => { setForm(f => ({ ...f, [key]: value })); setError('') }
  const setContent = (key: string, value: string) => { setForm(f => ({ ...f, content: { ...f.content, [key]: value } })); setError('') }

  function chooseTheme(id: string) {
    const previous = THEMES.find(t => t.id === form.template_id)
    const next = THEMES.find(t => t.id === id)!
    setForm(f => ({
      ...f,
      template_id: id,
      // Si los colores seguían los del tema anterior, acompañan al nuevo tema.
      primary_color: !previous || f.primary_color === previous.color ? next.color : f.primary_color,
      secondary_color: !previous || f.secondary_color === previous.color ? next.color : f.secondary_color,
    }))
  }

  const save = useCallback(async () => {
    if (busy) return
    if (slugError(form.slug) && form.slug !== saved.slug) { toast('Revisá la dirección de tu invitación.', 'error'); return }
    if (slugCheck && slugCheck.slug === form.slug && !slugCheck.available) { toast('Esa dirección ya está en uso. Elegí otra.', 'error'); return }
    // Un campo inválido dentro de una sección cerrada no puede mostrar su aviso: se abre primero.
    const invalid = formRef.current?.querySelector<HTMLElement>('input:invalid, select:invalid, textarea:invalid')
    if (invalid) {
      const details = invalid.closest('details')
      if (details) details.open = true
      requestAnimationFrame(() => formRef.current?.reportValidity())
      return
    }
    setBusy(true); setError('')
    const snapshot = form
    try {
      await sendJson('/api/dashboard/invitation', 'PUT', snapshot)
      setSaved(snapshot)
      toast('Cambios guardados. Tu invitación publicada ya está actualizada.', 'success')
      startRefresh(() => router.refresh())
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No pudimos guardar. Tus cambios siguen en el formulario.')
    } finally { setBusy(false) }
  }, [busy, form, router, saved.slug, slugCheck])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') { e.preventDefault(); void save() }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [save])

  function openSection(id: string) {
    const target = document.getElementById(id)
    if (target instanceof HTMLDetailsElement) { target.open = true; target.scrollIntoView({ behavior: 'smooth', block: 'start' }) }
  }

  const theme = THEMES.find(t => t.id === form.template_id) ?? THEMES[2]

  const contentInput = (field: ContentField) => {
    const value = form.content[field.key] ?? ''
    return <label className={s.field} key={field.key}>
      <span className={s.label}>{field.label}{field.optional && <em> · opcional</em>}</span>
      {field.type === 'textarea'
        ? <textarea className={s.textarea} maxLength={2000} value={value} placeholder={field.placeholder} onChange={e => setContent(field.key, e.target.value)} />
        : <input className={s.input} type={field.type ?? 'text'} maxLength={2000} value={value} placeholder={field.placeholder} onChange={e => setContent(field.key, e.target.value)} />}
      {field.hint && <span className={s.hint}>{field.hint}</span>}
    </label>
  }

  const section = (id: string, children: React.ReactNode, open = false) => {
    const info = SECTIONS.find(item => item.id === id)!
    return <details id={id} className={s.editorSection} open={open}>
      <summary><Icon name={info.icon} size={20} /><span><strong>{info.title}</strong><small>{info.summary}</small></span><Icon name="chevronDown" size={18} /></summary>
      <div className={s.editorFields}>{children}</div>
    </details>
  }

  return <div className={`${s.page} ${s.pageWide}`}>
    <header className={s.pageHeader}>
      <div>
        <p className={s.eyebrow}>Editor</p>
        <h1 className={s.pageTitle}>Personalizá tu invitación</h1>
        <p className={s.pageSubtitle}>{approved ? 'La vista previa cambia mientras escribís. Guardá para publicar los cambios en tu enlace.' : 'La vista previa cambia mientras escribís. Guardá para conservar tu avance.'}</p>
      </div>
      <div className={s.headerActions}>
        {approved
          ? <a href={'/' + saved.slug} target="_blank" rel="noreferrer" className={s.btnGhost}><Icon name="external" size={16} />Ver publicada</a>
          : <Link href="/dashboard" className={s.btnPrimary}><Icon name="card" size={16} />{status === 'pending' ? 'Ver mi pedido' : 'Elegir plan y publicar'}</Link>}
      </div>
    </header>

    {!approved && <p className={s.formNotice} role="status"><Icon name="info" /><span><strong>Es un borrador.</strong> Armala con tranquilidad: se publica cuando elegís un plan y verificamos tu transferencia. {status === 'pending' ? 'Tu pedido ya está en curso.' : 'No pagás nada hasta que estés conforme.'}</span></p>}

    <div className={s.editorLayout}>
      <form ref={formRef} className={s.editorForm} onSubmit={e => { e.preventDefault(); void save() }}>
        <nav className={s.editorTabs} aria-label="Secciones del editor">
          {SECTIONS.map(item => <button key={item.id} type="button" className={s.chip} onClick={() => openSection(item.id)}><Icon name={item.icon} size={14} />{item.title}</button>)}
        </nav>

        {section('basico', <>
          <div className={s.field}>
            <label htmlFor="slug" className={s.label}>Dirección de tu invitación</label>
            <div className={s.slugField} data-status={slugStatus}>
              <span aria-hidden="true">{host}/</span>
              <input id="slug" value={form.slug} onChange={e => set('slug', typingSlug(e.target.value))} onBlur={() => set('slug', slugify(form.slug))}
                minLength={3} maxLength={60} required autoComplete="off" autoCapitalize="none" spellCheck={false} placeholder="sofia-y-juan" aria-describedby="slug-hint" />
            </div>
            <span id="slug-hint" className={s.hint} role="status" data-tone={slugStatus === 'free' ? 'ok' : slugStatus === 'invalid' || slugStatus === 'taken' ? 'error' : undefined}>
              {slugStatus === 'checking' ? 'Revisando disponibilidad…'
                : slugStatus === 'free' ? '¡Está disponible!'
                : slugStatus === 'invalid' ? slugProblem
                : slugStatus === 'taken' ? (slugCheck?.message || 'Esa dirección ya está en uso. Elegí otra.')
                : 'Es el enlace que vas a compartir. Podés personalizarlo, por ejemplo con los nombres.'}
              {slugChanged && slugStatus !== 'invalid' && ' Si ya compartiste el enlace anterior, dejará de funcionar.'}
            </span>
            {slugStatus === 'taken' && !!slugCheck?.suggestions.length && (
              <div className={s.chips} role="group" aria-label="Direcciones disponibles parecidas">
                {slugCheck.suggestions.map(option => <button key={option} type="button" className={s.chip} onClick={() => set('slug', option)}>{option}</button>)}
              </div>
            )}
            {slugify(form.event_name) && slugify(form.event_name) !== form.slug && slugError(slugify(form.event_name)) === null && (
              <button type="button" className={`${s.btnSoft} ${s.sm}`} style={{ justifySelf: 'start' }} onClick={() => set('slug', slugify(form.event_name))}>
                <Icon name="link" size={14} />Usar “{slugify(form.event_name)}”
              </button>
            )}
          </div>
          <label className={s.field}><span className={s.label}>Nombres o título del evento</span>
            <input className={s.input} value={form.event_name} onChange={e => set('event_name', e.target.value)} required minLength={2} maxLength={160} placeholder="Sofía & Juan" />
          </label>
          <label className={s.field}><span className={s.label}>Frase superior <em>· opcional</em></span>
            <input className={s.input} value={form.content.headline ?? ''} onChange={e => setContent('headline', e.target.value)} maxLength={2000} placeholder="NOS CASAMOS" />
            <span className={s.hint}>Aparece arriba de los nombres. Ej.: Nos casamos, Mis 15, Celebramos.</span>
          </label>
          <div className={s.fieldRow}>
            <label className={s.field}><span className={s.label}>Fecha</span><input className={s.input} type="date" value={form.event_date} onChange={e => set('event_date', e.target.value)} required /></label>
            <label className={s.field}><span className={s.label}>Hora <em>· opcional</em></span><input className={s.input} type="time" value={form.content.time ?? ''} onChange={e => setContent('time', e.target.value)} /></label>
          </div>
          <label className={s.field}><span className={s.label}>Lugar</span><input className={s.input} value={form.venue} onChange={e => set('venue', e.target.value)} maxLength={300} placeholder="Salón, dirección y ciudad" /></label>
          <label className={s.field}><span className={s.label}>Enlace de Google Maps <em>· opcional</em></span>
            <input className={s.input} type="url" value={form.content.map_url ?? ''} onChange={e => setContent('map_url', e.target.value)} maxLength={2000} placeholder="https://maps.app.goo.gl/…" />
            <span className={s.hint}>En Google Maps tocá “Compartir” y copiá el enlace.</span>
          </label>
        </>, true)}

        {section('diseno', <>
          <div className={s.field}><span className={s.label}>Estilo</span>
            <div className={s.choiceGrid} style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(140px, 1fr))', gap: 10 }} role="radiogroup" aria-label="Estilo de la invitación">
              {THEMES.map(t => <label key={t.id} className={s.choiceCard} style={{ padding: 10, gap: 6 }}>
                <input type="radio" name="template" value={t.id} checked={form.template_id === t.id} onChange={() => chooseTheme(t.id)} />
                <div className={s.themeSwatch} data-theme={t.id} style={{ background: t.background, color: t.ink, minHeight: 74, padding: 10 }}><span style={{ color: t.color, fontSize: '1.3rem' }}>{t.symbol}</span></div>
                <small style={{ color: 'var(--text)', fontWeight: 500 }}>{t.name}</small>
              </label>)}
            </div>
          </div>
          <label className={s.field}><span className={s.label}>Apertura animada</span>
            <select className={s.select} value={form.content.opening_style ?? 'envelope'} onChange={e => setContent('opening_style', e.target.value)}>{OPENINGS.map(item => <option value={item.id} key={item.id}>{item.name} — {item.detail}</option>)}</select>
            <span className={s.hint}>Podés reproducirla con “Ver apertura” en la vista previa.</span>
          </label>
          {form.content.opening_style === 'polaroid' && <MediaUpload kind="photo" label="Foto de la polaroid" optional value={form.content.opening_photo_url ?? ''} onChange={url => setContent('opening_photo_url', url)}
            hint="Es la foto que se revela en la apertura. Si no subís una, se usa la foto de portada." />}
          <HeroBackgroundEditor content={form.content} onChange={setContent} />
          <div className={s.fieldRow}>
            <label className={s.field}><span className={s.label}>Color principal</span>
              <span className={s.colorField}><input type="color" value={form.primary_color} onChange={e => set('primary_color', e.target.value)} /><code>{form.primary_color}</code></span>
            </label>
            <label className={s.field}><span className={s.label}>Color de detalles</span>
              <span className={s.colorField}><input type="color" value={form.secondary_color} onChange={e => set('secondary_color', e.target.value)} /><code>{form.secondary_color}</code></span>
            </label>
          </div>
          {(form.primary_color !== theme.color || form.secondary_color !== theme.color) && <button type="button" className={`${s.btnSoft} ${s.sm}`} style={{ justifySelf: 'start' }} onClick={() => setForm(f => ({ ...f, primary_color: theme.color, secondary_color: theme.color }))}><Icon name="refresh" size={14} />Usar los colores del tema {theme.name}</button>}
        </>)}

        {section('contenido', CONTENT.contenido.map(contentInput))}

        {section('confirmaciones', <>
          {plan === 'whatsapp'
            ? <label className={s.field}><span className={s.label}>WhatsApp para recibir confirmaciones</span>
                <input className={s.input} type="tel" inputMode="tel" value={form.content.whatsapp ?? ''} onChange={e => setContent('whatsapp', e.target.value.replace(/[^\d+]/g, ''))} maxLength={16} placeholder="5491122334455" required />
                <span className={s.hint}>Código de país y número, sin espacios ni guiones. Ej.: 5491122334455.</span>
              </label>
            : <p className={s.formNotice}><Icon name="info" />Las respuestas llegan a tu sección Invitados. No necesitás configurar nada más.</p>}
          <div className={s.fieldRow}>
            <label className={s.field}><span className={s.label}>Confirmar hasta <em>· opcional</em></span><input className={s.input} type="date" value={form.content.deadline ?? ''} onChange={e => setContent('deadline', e.target.value)} /></label>
            {hasFeature(plan, 'guests') && <label className={s.field}><span className={s.label}>Capacidad máxima <em>· opcional</em></span>
              <input className={s.input} type="number" min="1" inputMode="numeric" value={form.max_capacity ?? ''} onChange={e => set('max_capacity', e.target.value)} placeholder="Sin límite" />
            </label>}
          </div>
        </>)}

        {section('regalos', <>
          <p className={s.hint}>Si completás el alias o el CBU, aparece una sección para regalar por transferencia.{hasFeature(plan, 'gifts') ? ' Los regalos de tu lista se cargan desde Lista de regalos.' : ''}</p>
          <div className={s.fieldRow}>{CONTENT.regalos.map(contentInput)}</div>
          {hasFeature(plan, 'gifts') && <label className={s.field}><span className={s.label}>WhatsApp para avisos de regalos <em>· opcional</em></span>
            <input className={s.input} type="tel" inputMode="tel" value={form.content.whatsapp ?? ''} onChange={e => setContent('whatsapp', e.target.value.replace(/[^\d+]/g, ''))} maxLength={16} placeholder="5491122334455" />
            <span className={s.hint}>Al reservar un regalo, tu invitado verá un botón para avisarte por WhatsApp a este número. Código de país y número, sin espacios. Ej.: 5491122334455.</span>
          </label>}
        </>)}

        {section('galeria', <GalleryEditor photos={form.content.gallery ?? ''} style={form.content.gallery_style ?? ''} title={form.content.gallery_title ?? ''}
          onPhotos={value => setContent('gallery', value)} onStyle={value => setContent('gallery_style', value)} onTitle={value => setContent('gallery_title', value)} />)}

        {section('multimedia', <>
          <MediaUpload kind="photo" label="Foto de portada" optional value={form.content.photo_url ?? ''} onChange={url => setContent('photo_url', url)}
            hint="Subila desde tu celular o computadora: la ajustamos sola. Aparece en la portada y al compartir el enlace." />
          <MediaUpload kind="audio" label="Música de fondo" optional value={form.content.music_url ?? ''} onChange={url => setContent('music_url', url)}
            hint="Archivo MP3 o M4A de hasta 4 MB. Suena cuando el invitado abre la invitación." />
          {CONTENT.multimedia.filter(field => field.key !== 'photo_url' && field.key !== 'music_url').map(contentInput)}
        </>)}

        {error && <p className={s.formError} role="alert"><Icon name="alert" size={16} />{error}</p>}

        <div className={s.saveBar} role="region" aria-label="Guardar cambios">
          <p><span className={s.dot} data-dirty={dirty || undefined} />{dirty ? 'Tenés cambios sin guardar' : 'Todo guardado'} <kbd>Ctrl S</kbd></p>
          <button type="button" className={`${s.iconBtn} ${s.previewJump}`} onClick={() => document.getElementById('vista-previa')?.scrollIntoView({ behavior: 'smooth', block: 'start' })} aria-label="Ir a la vista previa" title="Vista previa"><Icon name="eye" size={16} /></button>
          {dirty && <button type="button" className={`${s.btnGhost} ${s.sm}`} onClick={() => { setForm(saved); setError('') }} disabled={busy}>Descartar</button>}
          <button className={`${s.btnPrimary} ${s.sm}`} disabled={busy || !dirty}>{busy ? <><span className={s.spinner} />Guardando…</> : <><Icon name="check" size={15} />Guardar</>}</button>
        </div>
      </form>

      <section id="vista-previa" className={s.editorPreview} aria-label="Vista previa">
        <div className={s.previewBar}>
          <span><span className={s.dot} data-dirty={dirty || undefined} />Vista previa {dirty ? '· sin guardar' : ''}</span>
          <div className={s.segmented} role="group" aria-label="Tamaño de la vista previa">
            <button type="button" aria-pressed={device === 'phone'} onClick={() => setDevice('phone')} aria-label="Celular" title="Celular"><Icon name="phone" size={16} /></button>
            <button type="button" aria-pressed={device === 'desktop'} onClick={() => setDevice('desktop')} aria-label="Escritorio" title="Escritorio"><Icon name="monitor" size={16} /></button>
          </div>
        </div>
        <div className={s.device} data-mode={device}>
          <Invitation event={{ ...form, plan_id: plan }} preview embedded />
        </div>
      </section>
    </div>
  </div>
}
