'use client'
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { GALLERY_MAX, HERO_BG_MODES, HERO_BG_POSITIONS, HERO_BG_VEILS, OPENINGS, THEMES, httpUrl } from '@/lib/catalog'
import type { GuestPass, InvitationData } from '@/lib/invitation'
import { Divider, HeroCrest, HeroDecor, Icon, type IconName } from './Decor'
import Opening, { OPENING_TIMING, scatter } from './Opening'
import Gallery from './Gallery'
import Link from 'next/link'
import { invitationFonts } from './fonts'
import { useFitText } from './fitText'
import { track } from '@/lib/analytics'
import { siteHost } from '@/lib/site'
import s from './invitation.module.css'

type Gift = { id: string; name: string; description: string; status: string; image_url?: string; store_url?: string; price_range?: string }

const UNITS = [['días', 86400], ['horas', 3600], ['min', 60], ['seg', 1]] as const
const TIME_ZONE = 'America/Argentina/Buenos_Aires'
const AMBIENT = scatter(14, 23)
const AMBIENT_THEMES = ['romantico', 'boho', 'artdeco', 'acuarela']

// Componente aparte: solo la cuenta regresiva se vuelve a dibujar cada segundo.
function Countdown({ target }: { target: number }) {
  const [now, setNow] = useState<number | null>(null)
  useEffect(() => {
    const tick = () => setNow(Date.now())
    tick()
    const timer = setInterval(tick, 1000)
    return () => clearInterval(timer)
  }, [])
  if (now === null) return <div className={s.countdown} aria-hidden="true" />
  const total = Math.max(0, Math.floor((target - now) / 1000))
  if (!total) return <p className={s.countdownDone}>¡Llegó el gran día!</p>
  return <div className={s.countdown} role="timer" aria-label="Tiempo que falta para el evento">
    {UNITS.map(([label, size], index) => <span key={label}><b>{String(Math.floor((index ? total % UNITS[index - 1][1] : total) / size)).padStart(2, '0')}</b><small>{label}</small></span>)}
  </div>
}

function CopyValue({ value, label }: { value: string; label: string }) {
  const [state, setState] = useState<'idle' | 'ok' | 'error'>('idle')
  async function copy() {
    try { await navigator.clipboard.writeText(value); setState('ok') }
    catch { setState('error') }
    setTimeout(() => setState('idle'), 2200)
  }
  return <button type="button" onClick={copy} aria-live="polite">{state === 'ok' ? '✓ Copiado' : state === 'error' ? 'Seleccioná para copiar' : `Copiar ${label}`}</button>
}

// "Sofía & Juan" o "Sofía y Juan" se muestran como pareja; cualquier otro nombre queda entero.
function splitNames(name: string) {
  const parts = name.split(/\s+(?:&|y|e)\s+|\s*&\s*/i).map(part => part.trim()).filter(Boolean)
  return parts.length === 2 && parts.every(part => part.split(/\s+/).length <= 3) ? parts : [name.trim()]
}

// Contraste WCAG entre dos colores #rgb o #rrggbb (null si alguno no se puede leer).
function contrast(a: string, b: string) {
  const luminance = (hex: string) => {
    const digits = /^#([\da-f]{3}|[\da-f]{6})$/i.exec(hex.trim())?.[1]
    if (!digits) return null
    const full = digits.length === 3 ? digits.replace(/./g, d => d + d) : digits
    const [r, g, b] = [0, 2, 4].map(i => {
      const c = parseInt(full.slice(i, i + 2), 16) / 255
      return c <= .03928 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4
    })
    return .2126 * r + .7152 * g + .0722 * b
  }
  const [la, lb] = [luminance(a), luminance(b)]
  return la === null || lb === null ? null : (Math.max(la, lb) + .05) / (Math.min(la, lb) + .05)
}

// Texto sobre el color principal (botones, etiquetas): el color del tema que más contraste, o blanco/negro si ninguno se lee bien.
function textOn(accent: string, ...options: string[]) {
  const best = (colors: string[]) => colors.map(color => [color, contrast(accent, color) ?? 0] as const).sort((x, y) => y[1] - x[1])[0]
  const [color, ratio] = best(options)
  return ratio >= 4.5 ? color : best(['#ffffff', '#1c1917'])[0]
}

function initial(text: string) {
  return Array.from(text.replace(/^[^\p{L}\p{N}]+/u, ''))[0]?.toUpperCase() ?? ''
}

function Section({ id, kind, icon, eyebrow, title, index, theme, children }: { id?: string; kind: string; icon: IconName; eyebrow: string; title: string; index: number; theme: string; children: ReactNode }) {
  return <section id={id} className={s.section} data-section={kind} data-reveal>
    <div className={s.sectionHead}>
      <span className={s.icon}><Icon name={icon} /></span>
      <p className={s.eyebrow}><span className={s.index}>{String(index).padStart(2, '0')}</span>{eyebrow}</p>
      <h2>{title}</h2>
      <Divider theme={theme} />
    </div>
    <div className={s.sectionBody}>{children}</div>
  </section>
}

// preview: no envía respuestas ni reservas. embedded: se muestra dentro del editor, ya abierta.
export default function Invitation({ event, guest = null, preview = false, embedded = false }: { event: InvitationData; guest?: GuestPass | null; preview?: boolean; embedded?: boolean }) {
  const theme = THEMES.find(item => item.id === event.template_id) ?? THEMES[2]
  const c = event.content
  const openingStyle = OPENINGS.some(item => item.id === c.opening_style) ? c.opening_style : 'envelope'
  const [phase, setPhase] = useState<'closed' | 'opening' | 'open'>(embedded || openingStyle === 'none' ? 'open' : 'closed')
  const [playing, setPlaying] = useState(false)
  const [message, setMessage] = useState('')
  // Un invitado que ya respondió vuelve a ver su confirmación, con la opción de corregirla.
  const [rsvpDone, setRsvpDone] = useState<null | { name: string; status: string }>(guest && guest.status !== 'pending' ? { name: guest.name.split(' ')[0], status: guest.status } : null)
  const [sending, setSending] = useState(false)
  const [gifts, setGifts] = useState<Gift[]>([])
  const [giftMessage, setGiftMessage] = useState('')
  const [giftBusy, setGiftBusy] = useState<string | null>(null)
  const [mine, setMine] = useState<Record<string, string>>({})
  const [status, setStatus] = useState('confirmed')
  const [sentByWhatsapp, setSentByWhatsapp] = useState(false)
  const maxParty = guest?.invited ?? 20
  const [partySize, setPartySize] = useState(guest ? Math.min(maxParty, guest.status === 'confirmed' ? guest.party : maxParty) : 1)
  const audio = useRef<HTMLAudioElement>(null)
  const giftDialog = useRef<HTMLDialogElement>(null)
  const invitationRef = useRef<HTMLElement>(null)
  const openingTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  // Retraso con el que aparece la portada: coincide con el momento en que la apertura la deja ver.
  const [heroDelay, setHeroDelay] = useState(150)
  const key = useRef('')
  // Número del anfitrión: solo dígitos, para wa.me.
  const hostWhatsapp = (c.whatsapp || '').replace(/\D/g, '')
  const giftWhatsappUrl = (guest: string, gift: string) => 'https://wa.me/' + hostWhatsapp + '?text=' + encodeURIComponent(`Hola! Soy ${guest} y quiero regalarte ${gift}.`)
  const time = event.event_date ? new Date(event.event_date.slice(0, 10) + 'T' + (c.time || '12:00') + ':00-03:00') : null
  const target = time && !Number.isNaN(time.getTime()) ? time.getTime() : 0
  const storyVisible = phase !== 'closed'

  useEffect(() => () => {
    if (openingTimer.current) clearTimeout(openingTimer.current)
    document.documentElement.style.overflow = ''
  }, [])

  const revealObserver = useRef<IntersectionObserver | null>(null)
  useEffect(() => {
    if (!storyVisible) return
    if (!('IntersectionObserver' in window)) { revealObserver.current = null; return }
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          (entry.target as HTMLElement).dataset.visible = 'true'
          observer.unobserve(entry.target)
        }
      })
    }, { threshold: 0.12 })
    revealObserver.current = observer
    return () => { observer.disconnect(); revealObserver.current = null }
  }, [storyVisible, theme.id])

  // Sin dependencias: si el cliente agrega itinerario, dress code, etc. en el editor, esas secciones nuevas también se revelan.
  useEffect(() => {
    if (!storyVisible || !invitationRef.current) return
    const pending = invitationRef.current.querySelectorAll<HTMLElement>('[data-reveal]:not([data-visible])')
    if (!revealObserver.current) pending.forEach(element => { element.dataset.visible = 'true' })
    else pending.forEach(element => revealObserver.current!.observe(element))
  })

  async function toggleMusic() {
    if (!audio.current) return
    if (playing) { audio.current.pause(); setPlaying(false) }
    else {
      try { await audio.current.play(); setPlaying(true) }
      catch { setPlaying(false) }
    }
  }

  function openInvitation() {
    if (phase !== 'closed') return
    if (c.music_url) void toggleMusic()
    const timing = OPENING_TIMING[openingStyle] ?? { ms: 0, reveal: 0 }
    const duration = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : timing.ms
    setHeroDelay(Math.round(duration * timing.reveal))
    setPhase('opening')
    openingTimer.current = setTimeout(() => setPhase('open'), duration)
  }

  function replayOpening() {
    if (openingStyle === 'none') return
    if (openingTimer.current) clearTimeout(openingTimer.current)
    setPhase('closed')
    invitationRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (preview) { setMessage('Esta es una vista previa: las respuestas no se envían.'); return }
    setSending(true); setMessage('')
    const form = new FormData(e.currentTarget)
    const name = guest ? guest.name : String(form.get('name') || '').trim()
    const notes = String(form.get('notes') || '').trim()
    if (event.plan_id === 'whatsapp') {
      const text = name + ': ' + (status === 'confirmed' ? `Confirmo asistencia (${partySize} ${partySize === 1 ? 'persona' : 'personas'})` : 'No podré asistir') + '.' + (notes ? ' ' + notes : '')
      window.location.href = 'https://wa.me/' + c.whatsapp.replace(/\D/g, '') + '?text=' + encodeURIComponent(text)
      setMessage('Terminá de enviar el mensaje en WhatsApp para confirmar.'); setSending(false); setSentByWhatsapp(true); return
    }
    try {
      if (!key.current) {
        try { key.current = sessionStorage.getItem('rsvp-' + event.slug) || '' } catch {}
        if (!key.current) key.current = crypto.randomUUID()
        try { sessionStorage.setItem('rsvp-' + event.slug, key.current) } catch {}
      }
      const res = await fetch('/api/public/rsvp', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ slug: event.slug, name, status, notes, partySize: status === 'confirmed' ? partySize : 1, submissionKey: key.current, ...(guest ? { guestId: guest.id } : {}) }) })
      const data = await res.json().catch(() => null)
      if (!res.ok) throw new Error(data?.error)
      track('Confirmacion', { estado: status })
      setRsvpDone({ name: name.split(' ')[0], status })
      setStatus(status)
    } catch (err) { setMessage(err instanceof Error && err.message ? err.message : 'No pudimos guardar tu respuesta. Revisá tu conexión e intentá nuevamente.') }
    finally { setSending(false) }
  }

  async function loadGifts() {
    if (preview) { setGifts([{ id: 'demo', name: 'Un regalo para nuestro hogar', description: 'Acá aparecerán los regalos que agregues desde tu panel.', status: 'available' }]); return }
    setGiftMessage('Cargando regalos…')
    try {
      const res = await fetch('/api/public/gifts?slug=' + encodeURIComponent(event.slug), { cache: 'no-store' })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error)
      setGifts(data.gifts); setGiftMessage(data.gifts.length ? '' : 'La lista estará disponible pronto.')
    } catch { setGiftMessage('No pudimos cargar los regalos. Cerrá y volvé a abrir la lista para reintentar.') }
  }

  function openGifts() {
    const dialog = giftDialog.current
    if (!dialog) return
    if (!dialog.open) dialog.showModal()
    document.documentElement.style.overflow = 'hidden'
    void loadGifts()
  }

  async function reserve(e: React.FormEvent<HTMLFormElement>, gift: Gift) {
    e.preventDefault()
    const reservedBy = String(new FormData(e.currentTarget).get('name') || '').trim()
    if (preview) {
      // En la vista previa no se guarda nada, pero se muestra cómo lo ve el invitado, con el botón de WhatsApp incluido.
      setGifts(list => list.map(item => item.id === gift.id ? { ...item, status: 'reserved' } : item))
      setMine(current => ({ ...current, [gift.id]: reservedBy }))
      setGiftMessage('Vista previa: la reserva no se guarda, pero así lo ven tus invitados.')
      return
    }
    setGiftBusy(gift.id); setGiftMessage('')
    try {
      const res = await fetch('/api/public/gifts', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ slug: event.slug, giftId: gift.id, reservedBy }) })
      const data = await res.json()
      if (!res.ok) { if (res.status === 409) await loadGifts(); throw new Error(data.error) }
      setGifts(list => list.map(item => item.id === gift.id ? { ...item, status: 'reserved' } : item))
      setMine(current => ({ ...current, [gift.id]: reservedBy }))
      setGiftMessage(`¡Gracias! “${gift.name}” quedó reservado a tu nombre.${hostWhatsapp ? ' Podés avisarle por WhatsApp.' : ''}`)
    } catch (err) { setGiftMessage(err instanceof Error ? err.message : 'No pudimos reservar. Intentá nuevamente.') }
    finally { setGiftBusy(null) }
  }

  const dateOf = (options: Intl.DateTimeFormatOptions) => target ? time!.toLocaleDateString('es-AR', { timeZone: TIME_ZONE, ...options }) : ''
  const date = dateOf({ weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) || 'Nuestra fecha especial'
  const shortDate = dateOf({ day: '2-digit', month: '2-digit', year: 'numeric' }).replace(/\//g, ' · ')
  const calendarDate = (ms: number) => new Date(ms).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '')
  const calendarUrl = target ? 'https://calendar.google.com/calendar/render?action=TEMPLATE&text=' + encodeURIComponent(event.event_name) + '&dates=' + calendarDate(target) + '/' + calendarDate(target + 4 * 3600000) + '&location=' + encodeURIComponent(event.venue || '') : ''
  // Archivo .ics: lo abren Apple Calendar, Outlook y casi cualquier agenda (Google usa el enlace de arriba).
  function downloadCalendar() {
    if (!target) return
    const stamp = (ms: number) => new Date(ms).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '')
    const text = (value: string) => value.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n')
    const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Invitaciones Digitales//ES', 'CALSCALE:GREGORIAN', 'BEGIN:VEVENT',
      'UID:' + event.slug + '-' + target + '@invitaciones-digitales', 'DTSTAMP:' + stamp(target), 'DTSTART:' + stamp(target), 'DTEND:' + stamp(target + 4 * 3600000),
      'SUMMARY:' + text(event.event_name), ...(event.venue ? ['LOCATION:' + text(event.venue)] : []),
      ...(c.message ? ['DESCRIPTION:' + text(c.message.slice(0, 400))] : []), 'END:VEVENT', 'END:VCALENDAR']
    const url = URL.createObjectURL(new Blob([lines.join('\r\n')], { type: 'text/calendar;charset=utf-8' }))
    const link = document.createElement('a')
    link.href = url; link.download = (event.slug || 'evento') + '.ics'
    document.body.appendChild(link); link.click(); link.remove()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
  const itinerary = c.itinerary ? c.itinerary.split('\n').map(line => line.trim()).filter(Boolean).map(line => {
    const match = line.match(/^(\d{1,2}[:.]\d{2})\s*(?:h(?:s|rs)?\.?)?\s*[·•|—–:-]?\s*(.+)$/i)
    return match ? { time: match[1].replace('.', ':'), label: match[2] } : { time: '', label: line }
  }) : []
  const music = httpUrl(c.music_url)
  const galleryPhotos = (c.gallery || '').split('\n').map(line => httpUrl(line.trim())).filter(Boolean).slice(0, GALLERY_MAX)
  const photo = httpUrl(c.photo_url)
  // Foto de fondo de la portada. Si es la misma que la de portada no se repite adentro.
  const heroBg = httpUrl(c.hero_bg_url)
  const heroBgMode = HERO_BG_MODES.some(item => item.id === c.hero_bg_mode) ? c.hero_bg_mode : 'veil'
  const heroBgVeil = HERO_BG_VEILS.some(item => item.id === c.hero_bg_veil) ? c.hero_bg_veil : 'medium'
  const heroBgPos = HERO_BG_POSITIONS.some(item => item.id === c.hero_bg_pos) ? c.hero_bg_pos : 'center'
  const names = splitNames(event.event_name)
  const monogram = names.length === 2 ? `${initial(names[0])}&${initial(names[1])}` : initial(names[0])
  const showGifts = Boolean(c.bank_alias || c.bank_cbu || event.plan_id === 'full')
  const headline = c.headline || 'Estás invitado'
  const accent = event.primary_color || theme.color
  useFitText(invitationRef, [phase, theme.id, event.event_name, headline, openingStyle])
  let sectionIndex = 0
  const next = () => ++sectionIndex

  // Después de confirmar el invitado está más atento: se le ofrece armar la suya con el mismo diseño.
  const ownInvite = !preview && <a className={s.ownInvite} target="_blank" rel="noopener" onClick={() => track('Llamado tras confirmar', { invitacion: event.slug })}
    href={`/temas/${theme.id}?apertura=${openingStyle}&utm_source=invitacion&utm_medium=confirmacion&utm_campaign=${encodeURIComponent(event.slug)}`}>
    <small>¿Tenés un evento en camino?</small><strong>Armá tu invitación gratis <span aria-hidden="true">→</span></strong>
  </a>

  return <article ref={invitationRef} className={`${s.invitation} ${invitationFonts}`} data-theme={theme.id} data-phase={phase} data-preview={embedded || undefined}
    style={{ '--paper': theme.background, '--ink': theme.ink, '--accent': accent, '--accent-raw': accent, '--on-accent': textOn(accent, theme.background, theme.ink), '--secondary': event.secondary_color || theme.color, '--secondary-raw': event.secondary_color || theme.color, '--hero-delay': `${heroDelay}ms` } as CSSProperties}>
    {music && <><audio ref={audio} src={music} loop preload="none" /><button type="button" className={s.music} data-playing={playing || undefined} onClick={toggleMusic} aria-label={playing ? 'Pausar música' : 'Reproducir música'} aria-pressed={playing}><span className={s.bars} aria-hidden="true"><i /><i /><i /></span>{playing ? 'Pausar' : 'Música'}</button></>}
    {phase !== 'open' && <Opening guestName={guest?.name} style={openingStyle} names={names} monogram={monogram} headline={headline} date={shortDate || date} photo={httpUrl(c.opening_photo_url) || photo} leaving={phase === 'opening'} onOpen={openInvitation} eventName={event.event_name} />}
    {storyVisible && <div className={s.story}>
      {AMBIENT_THEMES.includes(theme.id) && <div className={s.ambient} aria-hidden="true">
        {AMBIENT.map(([x, y, size, delay], i) => <i key={i} style={{ left: `${x * 100}%`, '--z': size.toFixed(2), '--d': `${(delay * -16).toFixed(1)}s`, '--t': `${(14 + y * 10).toFixed(1)}s` } as CSSProperties} />)}
      </div>}
      {preview && openingStyle !== 'none' && <div className={s.replayBar}>
        <button type="button" className={s.replay} onClick={replayOpening} aria-label="Ver la apertura otra vez"><span aria-hidden="true">↻ Ver apertura</span></button>
      </div>}

      <header id="celebracion" className={s.hero} data-bg={heroBg ? heroBgMode : undefined} data-veil={heroBg ? heroBgVeil : undefined}>
        <div className={s.heroDecor} aria-hidden="true">
          {heroBg && <div className={s.heroPhoto} data-pos={heroBgPos}><img src={heroBg} alt="" fetchPriority="high" decoding="async" /></div>}
          {!(heroBg && heroBgMode === 'full') && <HeroDecor theme={theme.id} />}
        </div>
        {theme.id === 'editorial' && <p className={s.masthead}><span>Nº 01</span><span>Edición especial</span><span>{dateOf({ month: 'long', year: 'numeric' }) || 'Próximamente'}</span></p>}
        <HeroCrest theme={theme.id} monogram={monogram} />
        <p className={s.eyebrow}>{headline}</p>
        <h1 className={s.names} data-pair={names.length === 2 || undefined} data-fit>
          {names.length === 2 ? <><span>{names[0]}</span><span className={s.amp}>&</span><span>{names[1]}</span></> : <span>{names[0]}</span>}
        </h1>
        {target > 0 ? <div className={s.dateBlock}>
          <span>{dateOf({ weekday: 'long' })}</span>
          <b>{dateOf({ day: '2-digit' })}</b>
          <span>{dateOf({ month: 'long' })}{' '}<br />{dateOf({ year: 'numeric' })}</span>
          {c.time && <small>{c.time} h</small>}
        </div> : <p className={s.dateText}>{date}</p>}
        {guest && <aside className={s.pass} aria-label="Datos de tu invitación">
          <span>Invitación para</span>
          <strong>{guest.name}</strong>
          {guest.invited && <em>Válida para {guest.invited} {guest.invited === 1 ? 'persona' : 'personas'}</em>}
        </aside>}
        {photo && photo !== heroBg && <figure className={s.cover}><img src={photo} alt={event.event_name} fetchPriority="high" /></figure>}
        {c.message && <p className={s.lead} data-long={c.message.length > 140 || undefined}>{c.message}</p>}
        {target > 0 && <Countdown target={target} />}
        {calendarUrl && <div className={s.calendarActions}>
          <a className={s.button} target="_blank" rel="noreferrer" href={calendarUrl}><Icon name="calendar" size={17} />Google Calendar</a>
          <button type="button" className={s.button} onClick={downloadCalendar}><Icon name="calendar" size={17} />Apple / Outlook</button>
        </div>}
        <a href="#ubicacion" className={s.scrollCue} aria-label="Ir a los detalles"><span>Deslizá</span><Icon name="down" size={18} /></a>
      </header>

      {theme.id === 'moderno' && <div className={s.marquee} aria-hidden="true"><div>{Array.from({ length: 2 }, (_, half) => <span key={half}>{Array.from({ length: 4 }, (_, i) => <span key={i}>{event.event_name}<i>✦</i>{shortDate || headline}<i>✦</i></span>)}</span>)}</div></div>}

      <Section id="ubicacion" kind="location" icon="pin" eyebrow="Dónde celebramos" title="Te esperamos" index={next()} theme={theme.id}>
        <p className={s.venue}>{event.venue || 'Pronto compartiremos el lugar'}</p>
        {c.time && <p className={s.muted}>{date} · {c.time} h</p>}
        {httpUrl(c.map_url) && <a className={s.button} href={httpUrl(c.map_url)} target="_blank" rel="noreferrer"><Icon name="pin" size={17} />Cómo llegar</a>}
      </Section>

      {galleryPhotos.length > 0 && <Section id="galeria" kind="gallery" icon="camera" eyebrow="Nuestros momentos" title={c.gallery_title || 'Galería'} index={next()} theme={theme.id}>
        <Gallery photos={galleryPhotos} style={c.gallery_style || 'carousel'} eventName={event.event_name} />
      </Section>}

      {itinerary.length > 0 && <Section id="itinerario" kind="itinerary" icon="clock" eyebrow="El gran día" title="Itinerario" index={next()} theme={theme.id}>
        <ol className={s.timeline}>{itinerary.map((item, index) => <li key={index}>{item.time && <time>{item.time}</time>}<span>{item.label}</span></li>)}</ol>
      </Section>}

      {c.dress_code && <Section kind="dress" icon="dress" eyebrow="Vestimenta" title="Dress code" index={next()} theme={theme.id}><p className={s.prose}>{c.dress_code}</p></Section>}

      {showGifts && <Section id="regalos" kind="gifts" icon="gift" eyebrow="Mesa de regalos" title="Con todo nuestro amor" index={next()} theme={theme.id}>
        <p className={s.prose}>Tu presencia es nuestro mayor regalo. Si además querés hacernos un obsequio, te dejamos estas opciones.</p>
        {(c.bank_alias || c.bank_cbu) && <div className={s.bank}>
          {(c.bank_holder || c.bank_name) && <p className={s.bankHolder}>{[c.bank_holder, c.bank_name].filter(Boolean).join(' · ')}</p>}
          {c.bank_alias && <p><span>Alias</span><strong>{c.bank_alias}</strong><CopyValue value={c.bank_alias} label="alias" /></p>}
          {c.bank_cbu && <p><span>CBU / CVU</span><strong>{c.bank_cbu}</strong><CopyValue value={c.bank_cbu} label="CBU" /></p>}
        </div>}
        {event.plan_id === 'full' && <button type="button" className={s.button} onClick={openGifts}><Icon name="gift" size={17} />Ver lista de regalos</button>}
      </Section>}

      <Section id="asistencia" kind="rsvp" icon="rsvp" eyebrow="¿Nos acompañás?" title="Confirmá tu asistencia" index={next()} theme={theme.id}>
        {c.deadline && <p className={s.prose}>Te pedimos que confirmes antes del <strong>{c.deadline.split('-').reverse().join('/')}</strong>.</p>}
        {rsvpDone ? <div className={s.thanks} role="status">
          <span aria-hidden="true"><Icon name={rsvpDone.status === 'confirmed' ? 'heart' : 'rsvp'} size={40} /></span>
          <h3>{rsvpDone.status === 'confirmed' ? `¡Gracias${rsvpDone.name ? ', ' + rsvpDone.name : ''}! Te esperamos.` : `Gracias por avisarnos${rsvpDone.name ? ', ' + rsvpDone.name : ''}.`}</h3>
          <p>{rsvpDone.status === 'confirmed' ? 'Tu confirmación quedó guardada.' : 'Te vamos a extrañar. Tu respuesta quedó guardada.'}</p>
          <button type="button" className={s.close} onClick={() => setRsvpDone(null)}>Corregir mi respuesta</button>
          {ownInvite}
        </div> : <form className={s.rsvp} onSubmit={submit}>
          {guest
            ? <p className={s.respondingAs}>Respondés por <strong>{guest.name}</strong></p>
            : <label>Nombre y apellido<input name="name" required minLength={2} maxLength={120} autoComplete="name" placeholder="Como figura en la invitación" /></label>}
          <fieldset className={s.choice}>
            <legend>¿Vas a venir?</legend>
            <label><input type="radio" name="status" value="confirmed" checked={status === 'confirmed'} onChange={() => setStatus('confirmed')} /><span>Sí, voy a estar</span></label>
            <label><input type="radio" name="status" value="declined" checked={status === 'declined'} onChange={() => setStatus('declined')} /><span>No voy a poder</span></label>
          </fieldset>
          {status === 'confirmed' && <div className={s.stepperField}>
            <span id="party-label">¿Cuántas personas?{guest?.invited ? <small> (hasta {guest.invited})</small> : null}</span>
            <div className={s.stepper} role="group" aria-labelledby="party-label">
              <button type="button" onClick={() => setPartySize(n => Math.max(1, n - 1))} disabled={partySize <= 1} aria-label="Una persona menos">−</button>
              <output aria-live="polite">{partySize}</output>
              <button type="button" onClick={() => setPartySize(n => Math.min(maxParty, n + 1))} disabled={partySize >= maxParty} aria-label="Una persona más">+</button>
            </div>
          </div>}
          <label><span>Mensaje para {event.event_name.length > 40 ? 'los anfitriones' : event.event_name} <small>(opcional)</small></span><textarea name="notes" maxLength={500} placeholder="Restricciones alimentarias, un saludo…" /></label>
          <p className={s.privacy}>Tus datos se usan solo para esta invitación y se eliminan 30 días después del evento. <Link href="/privacidad" target="_blank" rel="noreferrer">Política de privacidad</Link></p>
          <button className={s.button} disabled={sending || (!preview && event.plan_id === 'whatsapp' && !c.whatsapp)}>{sending ? 'Enviando…' : event.plan_id === 'whatsapp' ? 'Confirmar por WhatsApp' : 'Enviar mi respuesta'}</button>
        </form>}
        <p role="status" className={s.feedback}>{message}</p>
        {sentByWhatsapp && ownInvite}
      </Section>

      {httpUrl(c.album_url) && <Section kind="album" icon="camera" eyebrow="Un recuerdo compartido" title="Nuestro álbum" index={next()} theme={theme.id}>
        <p className={s.prose}>{c.album_message || 'Compartí tus fotos y videos del gran día.'}</p>
        <a href={httpUrl(c.album_url)} target="_blank" rel="noreferrer" className={s.button}><Icon name="camera" size={17} />Abrir álbum</a>
      </Section>}

      <footer className={s.footer} data-reveal>
        <span className={s.monogram} aria-hidden="true">{monogram}</span>
        <p className={s.footerNames}>{event.event_name}</p>
        <p className={s.muted}>{date}</p>
        <p className={s.footerNote}>Gracias por ser parte de este día</p>
        <a href="#celebracion">↑ Volver al inicio</a>
        {(!preview || embedded) && <a className={s.madeWith} href={`/?utm_source=invitacion&utm_medium=pie&utm_campaign=${encodeURIComponent(event.slug)}`} target="_blank" rel="noopener"><span>Invitación hecha en <strong>{siteHost()}</strong></span><em>Hacé la tuya →</em></a>}
      </footer>
    </div>}

    {storyVisible && event.plan_id === 'full' && <dialog ref={giftDialog} className={s.giftDialog} aria-labelledby="gift-dialog-title"
      onClose={() => { document.documentElement.style.overflow = '' }}
      onClick={e => { if (e.target === e.currentTarget) e.currentTarget.close() }}>
      <header className={s.giftHead}>
        <div><p className={s.eyebrow}>Mesa de regalos</p><h3 id="gift-dialog-title">Lista de regalos</h3></div>
        <button type="button" className={s.giftClose} onClick={() => giftDialog.current?.close()} aria-label="Cerrar la lista de regalos"><Icon name="close" size={20} /></button>
      </header>
      <div className={s.giftBody}>
        <p role="status" className={s.feedback}>{giftMessage}</p>
        <div className={s.giftGrid}>{gifts.map(gift => <div key={gift.id} className={s.gift} data-status={gift.status} data-mine={mine[gift.id] ? true : undefined}>
          {httpUrl(gift.image_url) && <img src={httpUrl(gift.image_url)} alt="" loading="lazy" />}<h4>{gift.name}</h4>{gift.description && <p>{gift.description}</p>}{gift.price_range && <p className={s.muted}>{gift.price_range}</p>}
          {gift.status === 'available' ? <>{httpUrl(gift.store_url) && <a href={httpUrl(gift.store_url)} target="_blank" rel="noreferrer">Ver en tienda ↗</a>}
            <form onSubmit={e => reserve(e, gift)}><label>Tu nombre<input name="name" required minLength={2} maxLength={120} autoComplete="name" defaultValue={guest?.name ?? ''} /></label><button className={s.button} disabled={giftBusy === gift.id}>{giftBusy === gift.id ? 'Reservando…' : 'Reservar este regalo'}</button></form>
          </> : <>
            <strong className={s.reserved}>✓ {mine[gift.id] ? 'Reservado a tu nombre' : gift.status === 'delivered' ? 'Ya regalado' : 'Reservado'}</strong>
            {mine[gift.id] && hostWhatsapp && <a className={`${s.button} ${s.whatsapp}`} href={giftWhatsappUrl(mine[gift.id], gift.name)} target="_blank" rel="noreferrer"><Icon name="chat" size={17} />Avisar por WhatsApp</a>}
          </>}
        </div>)}</div>
      </div>
    </dialog>}
  </article>
}
