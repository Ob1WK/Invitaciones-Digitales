'use client'
import { useEffect, useRef, useState } from 'react'
import { OPENINGS, THEMES, httpUrl } from '@/lib/catalog'
import type { InvitationData } from '@/lib/invitation'
import s from './invitation.module.css'

type Gift = { id: string; name: string; description: string; status: string; image_url?: string; store_url?: string; price_range?: string }

const UNITS = [['días', 86400], ['horas', 3600], ['min', 60], ['seg', 1]] as const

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

// preview: no envía respuestas ni reservas. embedded: se muestra dentro del editor, ya abierta.
export default function Invitation({ event, preview = false, embedded = false }: { event: InvitationData; preview?: boolean; embedded?: boolean }) {
  const theme = THEMES.find(item => item.id === event.template_id) ?? THEMES[2]
  const c = event.content
  const openingStyle = OPENINGS.some(item => item.id === c.opening_style) ? c.opening_style : 'envelope'
  const [opened, setOpened] = useState(embedded || openingStyle === 'none')
  const [openingNow, setOpeningNow] = useState(false)
  const [playing, setPlaying] = useState(false)
  const [message, setMessage] = useState('')
  const [rsvpDone, setRsvpDone] = useState<null | { name: string; status: string }>(null)
  const [sending, setSending] = useState(false)
  const [gifts, setGifts] = useState<Gift[]>([])
  const [giftMessage, setGiftMessage] = useState('')
  const [giftBusy, setGiftBusy] = useState<string | null>(null)
  const [status, setStatus] = useState('confirmed')
  const [partySize, setPartySize] = useState(1)
  const audio = useRef<HTMLAudioElement>(null)
  const giftRef = useRef<HTMLDetailsElement>(null)
  const invitationRef = useRef<HTMLElement>(null)
  const openingTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const key = useRef('')
  const time = event.event_date ? new Date(event.event_date.slice(0, 10) + 'T' + (c.time || '12:00') + ':00-03:00') : null
  const target = time && !Number.isNaN(time.getTime()) ? time.getTime() : 0

  useEffect(() => () => { if (openingTimer.current) clearTimeout(openingTimer.current) }, [])

  useEffect(() => {
    if (!opened || !invitationRef.current) return
    const elements = invitationRef.current.querySelectorAll<HTMLElement>('[data-reveal]')
    if (!('IntersectionObserver' in window)) {
      elements.forEach(element => { element.dataset.visible = 'true' })
      return
    }
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          (entry.target as HTMLElement).dataset.visible = 'true'
          observer.unobserve(entry.target)
        }
      })
    }, { threshold: 0.14 })
    elements.forEach(element => observer.observe(element))
    return () => observer.disconnect()
  }, [opened, theme.id])

  async function toggleMusic() {
    if (!audio.current) return
    if (playing) { audio.current.pause(); setPlaying(false) }
    else {
      try { await audio.current.play(); setPlaying(true) }
      catch { setPlaying(false) }
    }
  }

  function openInvitation() {
    if (openingNow) return
    setOpeningNow(true)
    if (c.music_url) void toggleMusic()
    const delay = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 950
    openingTimer.current = setTimeout(() => { setOpened(true); setOpeningNow(false) }, delay)
  }

  function replayOpening() {
    if (openingStyle === 'none') return
    if (openingTimer.current) clearTimeout(openingTimer.current)
    setOpeningNow(false); setOpened(false)
    invitationRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (preview) { setMessage('Esta es una vista previa: las respuestas no se envían.'); return }
    setSending(true); setMessage('')
    const form = new FormData(e.currentTarget)
    const name = String(form.get('name') || '').trim()
    const notes = String(form.get('notes') || '').trim()
    if (event.plan_id === 'whatsapp') {
      const text = name + ': ' + (status === 'confirmed' ? `Confirmo asistencia (${partySize} ${partySize === 1 ? 'persona' : 'personas'})` : 'No podré asistir') + '.' + (notes ? ' ' + notes : '')
      window.location.href = 'https://wa.me/' + c.whatsapp.replace(/\D/g, '') + '?text=' + encodeURIComponent(text)
      setMessage('Terminá de enviar el mensaje en WhatsApp para confirmar.'); setSending(false); return
    }
    try {
      if (!key.current) {
        try { key.current = sessionStorage.getItem('rsvp-' + event.slug) || '' } catch {}
        if (!key.current) key.current = crypto.randomUUID()
        try { sessionStorage.setItem('rsvp-' + event.slug, key.current) } catch {}
      }
      const res = await fetch('/api/public/rsvp', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ slug: event.slug, name, status, notes, partySize: status === 'confirmed' ? partySize : 1, submissionKey: key.current }) })
      const data = await res.json().catch(() => null)
      if (!res.ok) throw new Error(data?.error)
      setRsvpDone({ name: name.split(' ')[0], status })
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

  async function reserve(e: React.FormEvent<HTMLFormElement>, gift: Gift) {
    e.preventDefault()
    if (preview) { setGiftMessage('Vista previa: no se reservan regalos.'); return }
    setGiftBusy(gift.id); setGiftMessage('')
    const reservedBy = new FormData(e.currentTarget).get('name')
    try {
      const res = await fetch('/api/public/gifts', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ slug: event.slug, giftId: gift.id, reservedBy }) })
      const data = await res.json()
      if (!res.ok) { if (res.status === 409) await loadGifts(); throw new Error(data.error) }
      setGifts(list => list.map(item => item.id === gift.id ? { ...item, status: 'reserved' } : item))
      setGiftMessage(`¡Gracias! “${gift.name}” quedó reservado a tu nombre.`)
    } catch (err) { setGiftMessage(err instanceof Error ? err.message : 'No pudimos reservar. Intentá nuevamente.') }
    finally { setGiftBusy(null) }
  }

  const date = target ? time!.toLocaleDateString('es-AR', { timeZone: 'America/Argentina/Buenos_Aires', weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) : 'Nuestra fecha especial'
  const calendarDate = (ms: number) => new Date(ms).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '')
  const calendarUrl = target ? 'https://calendar.google.com/calendar/render?action=TEMPLATE&text=' + encodeURIComponent(event.event_name) + '&dates=' + calendarDate(target) + '/' + calendarDate(target + 4 * 3600000) + '&location=' + encodeURIComponent(event.venue || '') : ''
  const itinerary = c.itinerary ? c.itinerary.split('\n').map(line => line.trim()).filter(Boolean) : []
  const music = httpUrl(c.music_url)

  return <article ref={invitationRef} className={s.invitation} data-theme={theme.id} data-preview={embedded || undefined} style={{ '--paper': theme.background, '--ink': theme.ink, '--accent': event.primary_color || theme.color, '--secondary': event.secondary_color || theme.color } as React.CSSProperties}>
    {music && <><audio ref={audio} src={music} loop preload="none" /><button type="button" className={s.music} data-playing={playing || undefined} onClick={toggleMusic} aria-label={playing ? 'Pausar música' : 'Reproducir música'} aria-pressed={playing}><span aria-hidden="true">♫</span>{playing ? 'Pausar' : 'Música'}</button></>}
    {!opened ? <section className={s.opening} data-opening={openingStyle} data-leaving={openingNow || undefined}>
      <span className={s.openingPanel} aria-hidden="true" /><span className={s.openingPanel} aria-hidden="true" />
      <div className={s.sparkles} aria-hidden="true"><i /><i /><i /><i /><i /></div>
      <p>UNA INVITACIÓN PARA VOS</p>
      <button type="button" className={s.openingCard} onClick={openInvitation} disabled={openingNow} aria-label={'Abrir invitación de ' + event.event_name}>
        <span className={s.openingSymbol}>{theme.symbol}</span><strong>{event.event_name}</strong><small>{openingNow ? 'Abriendo…' : 'Tocá para abrir'}</small>
      </button>
    </section> : <div className={s.story}>
      <nav className={s.nav} aria-label="Secciones de la invitación">
        <a href="#celebracion">Inicio</a><a href="#ubicacion">Lugar</a>
        {(c.bank_alias || c.bank_cbu || event.plan_id === 'full') && <a href="#regalos">Regalos</a>}
        <a href="#asistencia">Confirmar</a>
        {preview && openingStyle !== 'none' && <button type="button" className={s.replay} onClick={replayOpening}>↻ Ver apertura</button>}
      </nav>
      <header id="celebracion" className={s.hero} data-reveal>
        <span className={s.ornament} aria-hidden="true">{theme.symbol}</span><p>{c.headline || 'ESTÁS INVITADO'}</p>
        <h1>{event.event_name}</h1><p className={s.date}>{date}{c.time ? ' · ' + c.time + ' h' : ''}</p>
        {httpUrl(c.photo_url) && <img className={s.cover} src={httpUrl(c.photo_url)} alt={event.event_name} fetchPriority="high" />}
        {c.message && <p className={s.prose}>{c.message}</p>}
        {target > 0 && <Countdown target={target} />}
        {calendarUrl && <a className={s.button} target="_blank" rel="noreferrer" href={calendarUrl}>Agendar la fecha</a>}
      </header>
      <section id="ubicacion" className={s.section} data-section="location" data-reveal><p>DÓNDE CELEBRAMOS</p><h2>Te esperamos</h2><p>{event.venue || 'Pronto compartiremos el lugar'}</p>{c.time && <p className={s.muted}>{c.time} h</p>}{httpUrl(c.map_url) && <a className={s.button} href={httpUrl(c.map_url)} target="_blank" rel="noreferrer">Cómo llegar ↗</a>}</section>
      {itinerary.length > 0 && <section className={s.section} data-section="itinerary" data-reveal><p>EL GRAN DÍA</p><h2>Itinerario</h2><ol className={s.timeline}>{itinerary.map((line, index) => <li key={index}>{line}</li>)}</ol></section>}
      {c.dress_code && <section className={s.section} data-section="dress" data-reveal><p>VESTIMENTA</p><h2>Dress code</h2><p className={s.prose}>{c.dress_code}</p></section>}
      {(c.bank_alias || c.bank_cbu || event.plan_id === 'full') && <section id="regalos" className={s.section} data-section="gifts" data-reveal><p>MESA DE REGALOS</p><h2>Con todo nuestro amor</h2><p>Tu presencia es nuestro mayor regalo.</p>
        {(c.bank_alias || c.bank_cbu) && <div className={s.bank}>
          {(c.bank_holder || c.bank_name) && <p>{[c.bank_holder, c.bank_name].filter(Boolean).join(' · ')}</p>}
          {c.bank_alias && <p>Alias: <strong>{c.bank_alias}</strong> <CopyValue value={c.bank_alias} label="alias" /></p>}
          {c.bank_cbu && <p>CBU / CVU: <strong>{c.bank_cbu}</strong> <CopyValue value={c.bank_cbu} label="CBU" /></p>}
        </div>}
        {event.plan_id === 'full' && <details ref={giftRef} className={s.giftList} onToggle={e => { if (e.currentTarget.open) void loadGifts() }}><summary className={s.button}>Ver lista de regalos</summary>
          <p role="status" className={s.feedback}>{giftMessage}</p>
          <div className={s.giftGrid}>{gifts.map(gift => <div key={gift.id} className={s.gift} data-status={gift.status}>
            {httpUrl(gift.image_url) && <img src={httpUrl(gift.image_url)} alt="" loading="lazy" />}<h3>{gift.name}</h3>{gift.description && <p>{gift.description}</p>}{gift.price_range && <p className={s.muted}>{gift.price_range}</p>}
            {gift.status === 'available' ? <>{httpUrl(gift.store_url) && <a href={httpUrl(gift.store_url)} target="_blank" rel="noreferrer">Ver en tienda ↗</a>}
              <form onSubmit={e => reserve(e, gift)}><label>Tu nombre<input name="name" required minLength={2} maxLength={120} autoComplete="name" /></label><button className={s.button} disabled={giftBusy === gift.id}>{giftBusy === gift.id ? 'Reservando…' : 'Reservar este regalo'}</button></form>
            </> : <strong className={s.reserved}>✓ {gift.status === 'delivered' ? 'Ya regalado' : 'Reservado'}</strong>}
          </div>)}</div>
          <button type="button" className={s.close} onClick={() => { if (giftRef.current) { giftRef.current.open = false; giftRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' }) } }}>Cerrar la lista</button>
        </details>}
      </section>}
      <section id="asistencia" className={s.section} data-section="rsvp" data-reveal><p>¿NOS ACOMPAÑÁS?</p><h2>Confirmá tu asistencia</h2>{c.deadline && <p>Te pedimos que confirmes antes del {c.deadline.split('-').reverse().join('/')}.</p>}
        {rsvpDone ? <div className={s.thanks} role="status">
          <span aria-hidden="true">{rsvpDone.status === 'confirmed' ? '♡' : '✉'}</span>
          <h3>{rsvpDone.status === 'confirmed' ? `¡Gracias${rsvpDone.name ? ', ' + rsvpDone.name : ''}! Te esperamos.` : `Gracias por avisarnos${rsvpDone.name ? ', ' + rsvpDone.name : ''}.`}</h3>
          <p>{rsvpDone.status === 'confirmed' ? 'Tu confirmación quedó guardada.' : 'Te vamos a extrañar. Tu respuesta quedó guardada.'}</p>
          <button type="button" className={s.close} onClick={() => setRsvpDone(null)}>Corregir mi respuesta</button>
        </div> : <form className={s.rsvp} onSubmit={submit}>
          <label>Nombre y apellido<input name="name" required minLength={2} maxLength={120} autoComplete="name" placeholder="Como figura en la invitación" /></label>
          <fieldset className={s.choice}>
            <legend>¿Vas a venir?</legend>
            <label><input type="radio" name="status" value="confirmed" checked={status === 'confirmed'} onChange={() => setStatus('confirmed')} /><span>Sí, voy a estar</span></label>
            <label><input type="radio" name="status" value="declined" checked={status === 'declined'} onChange={() => setStatus('declined')} /><span>No voy a poder</span></label>
          </fieldset>
          {status === 'confirmed' && <div className={s.stepperField}>
            <span id="party-label">¿Cuántas personas?</span>
            <div className={s.stepper} role="group" aria-labelledby="party-label">
              <button type="button" onClick={() => setPartySize(n => Math.max(1, n - 1))} disabled={partySize <= 1} aria-label="Una persona menos">−</button>
              <output aria-live="polite">{partySize}</output>
              <button type="button" onClick={() => setPartySize(n => Math.min(20, n + 1))} disabled={partySize >= 20} aria-label="Una persona más">+</button>
            </div>
          </div>}
          <label><span>Mensaje para {event.event_name.length > 40 ? 'los anfitriones' : event.event_name} <small>(opcional)</small></span><textarea name="notes" maxLength={500} placeholder="Restricciones alimentarias, un saludo…" /></label>
          <button className={s.button} disabled={sending || (!preview && event.plan_id === 'whatsapp' && !c.whatsapp)}>{sending ? 'Enviando…' : event.plan_id === 'whatsapp' ? 'Confirmar por WhatsApp' : 'Enviar mi respuesta'}</button>
        </form>}
        <p role="status" className={s.feedback}>{message}</p>
      </section>
      {httpUrl(c.album_url) && <section className={s.section} data-section="album" data-reveal><p>UN RECUERDO COMPARTIDO</p><h2>Nuestro álbum</h2><p>{c.album_message || 'Compartí tus fotos y videos del gran día.'}</p><a href={httpUrl(c.album_url)} target="_blank" rel="noreferrer" className={s.button}>Abrir álbum ↗</a></section>}
      <footer className={s.section} data-section="footer" data-reveal><span className={s.ornament} aria-hidden="true">{theme.symbol}</span><h2>{event.event_name}</h2><p>{date}</p><a href="#celebracion">↑ Volver al inicio</a></footer>
    </div>}
  </article>
}
