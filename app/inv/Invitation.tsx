'use client'
import { useEffect, useRef, useState } from 'react'
import { OPENINGS, THEMES, httpUrl } from '@/lib/catalog'
import type { InvitationData } from '@/lib/invitation'
import s from './invitation.module.css'

type Gift = { id: string; name: string; description: string; status: string; image_url?: string; store_url?: string; price_range?: string }

export default function Invitation({ event, preview = false }: { event: InvitationData; preview?: boolean }) {
  const theme = THEMES.find(item => item.id === event.template_id) ?? THEMES[2]
  const c = event.content
  const openingStyle = OPENINGS.some(item => item.id === c.opening_style) ? c.opening_style : 'envelope'
  const [opened, setOpened] = useState(preview || openingStyle === 'none')
  const [openingNow, setOpeningNow] = useState(false)
  const [playing, setPlaying] = useState(false)
  const [countdown, setCountdown] = useState('')
  const [message, setMessage] = useState('')
  const [rsvpDone, setRsvpDone] = useState(false)
  const [sending, setSending] = useState(false)
  const [gifts, setGifts] = useState<Gift[]>([])
  const [giftMessage, setGiftMessage] = useState('')
  const [giftBusy, setGiftBusy] = useState<string | null>(null)
  const [status, setStatus] = useState('confirmed')
  const audio = useRef<HTMLAudioElement>(null)
  const giftRef = useRef<HTMLDetailsElement>(null)
  const invitationRef = useRef<HTMLElement>(null)
  const openingTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const key = useRef('')
  const time = event.event_date ? new Date(event.event_date.slice(0, 10) + 'T' + (c.time || '12:00') + ':00-03:00') : null
  const target = time?.getTime() ?? 0

  useEffect(() => {
    if (!target) return
    function update() {
      const seconds = Math.max(0, Math.floor((target - Date.now()) / 1000))
      setCountdown(seconds ? Math.floor(seconds / 86400) + ' días · ' + Math.floor(seconds % 86400 / 3600) + ' h · ' + Math.floor(seconds % 3600 / 60) + ' min' : '¡Llegó el gran día!')
    }
    update()
    const timer = setInterval(update, 1000)
    return () => clearInterval(timer)
  }, [target])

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
      catch { setMessage('Tocá el control de música para reproducirla.') }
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
    if (preview) { setMessage('Esta es una vista previa. No se envían confirmaciones.'); return }
    setSending(true); setMessage('')
    const form = new FormData(e.currentTarget)
    const name = String(form.get('name') || '').trim()
    const notes = String(form.get('notes') || '').trim()
    const partySize = Number(form.get('partySize') || 1)
    if (event.plan_id === 'whatsapp') {
      const text = name + ': ' + (status === 'confirmed' ? 'Confirmo asistencia (' + partySize + ' personas)' : 'No podré asistir') + '. ' + notes
      window.location.href = 'https://wa.me/' + c.whatsapp.replace(/\D/g, '') + '?text=' + encodeURIComponent(text)
      setMessage('Terminá de enviar el mensaje en WhatsApp para confirmar.'); setSending(false); return
    }
    try {
      if (!key.current) {
        try { key.current = sessionStorage.getItem('rsvp-' + event.slug) || '' } catch {}
        if (!key.current) key.current = crypto.randomUUID()
        try { sessionStorage.setItem('rsvp-' + event.slug, key.current) } catch {}
      }
      const res = await fetch('/api/public/rsvp', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ slug: event.slug, name, status, notes, partySize, submissionKey: key.current }) })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error)
      setRsvpDone(true); setMessage('¡Gracias! Tu respuesta quedó guardada.')
    } catch (err) { setMessage(err instanceof Error ? err.message : 'No pudimos guardar tu respuesta. Intentá nuevamente.') }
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
      setGiftMessage('¡Listo! El regalo quedó reservado a tu nombre.')
    } catch (err) { setGiftMessage(err instanceof Error ? err.message : 'No pudimos reservar. Intentá nuevamente.') }
    finally { setGiftBusy(null) }
  }

  async function copy(value: string) {
    try { await navigator.clipboard.writeText(value); setMessage('Datos copiados.') }
    catch { setMessage('No se pudo copiar. Podés seleccionar el texto para copiarlo.') }
  }

  const date = time && !Number.isNaN(target) ? time.toLocaleDateString('es-AR', { timeZone: 'America/Argentina/Buenos_Aires', day: 'numeric', month: 'long', year: 'numeric' }) : 'Nuestra fecha especial'

  return <article ref={invitationRef} className={s.invitation} data-theme={theme.id} style={{ '--paper': theme.background, '--ink': theme.ink, '--accent': event.primary_color || theme.color, '--secondary': event.secondary_color || theme.color } as React.CSSProperties}>
    {httpUrl(c.music_url) && <><audio ref={audio} src={httpUrl(c.music_url)} loop preload="none" /><button type="button" className={s.music} onClick={toggleMusic} aria-label={playing ? 'Pausar música' : 'Reproducir música'}>{playing ? '♫ Pausar' : '♫ Música'}</button></>}
    {!opened ? <section className={s.opening} data-opening={openingStyle} data-leaving={openingNow || undefined}>
      <span className={s.openingPanel} aria-hidden="true" /><span className={s.openingPanel} aria-hidden="true" />
      <div className={s.sparkles} aria-hidden="true"><i /><i /><i /><i /><i /></div>
      <p>UNA INVITACIÓN PARA VOS</p>
      <button type="button" className={s.openingCard} onClick={openInvitation} disabled={openingNow} aria-label={'Abrir invitación de ' + event.event_name}>
        <span className={s.openingSymbol}>{theme.symbol}</span><strong>{event.event_name}</strong><small>{openingNow ? 'Abriendo…' : 'Tocá para abrir'}</small>
      </button>
    </section> : <div className={s.story}>
      <nav className={s.nav} aria-label="Secciones de la invitación"><a href="#celebracion">Inicio</a><a href="#ubicacion">Lugar</a><a href="#asistencia">Confirmar</a>{preview && openingStyle !== 'none' && <button type="button" className={s.replay} onClick={replayOpening}>↻ Ver apertura</button>}</nav>
      <header id="celebracion" className={s.hero} data-reveal>
        <span className={s.ornament} aria-hidden="true">{theme.symbol}</span><p>{c.headline || 'ESTÁS INVITADO'}</p>
        <h1>{event.event_name}</h1><p>{date}{c.time ? ' · ' + c.time + ' h' : ''}</p>
        {httpUrl(c.photo_url) && <img className={s.cover} src={httpUrl(c.photo_url)} alt={event.event_name} />}
        {c.message && <p className={s.prose}>{c.message}</p>}
        <p className={s.countdown}>{countdown}</p>
        {target > 0 && <a className={s.button} target="_blank" rel="noreferrer" href={'https://calendar.google.com/calendar/render?action=TEMPLATE&text=' + encodeURIComponent(event.event_name) + '&dates=' + new Date(target).toISOString().replace(/[-:]/g, '').replace('.000', '') + '/' + new Date(target + 4 * 3600000).toISOString().replace(/[-:]/g, '').replace('.000', '') + '&location=' + encodeURIComponent(event.venue || '')}>Agendar la fecha</a>}
      </header>
      <section id="ubicacion" className={s.section} data-section="location" data-reveal><p>DÓNDE CELEBRAMOS</p><h2>Te esperamos</h2><p>{event.venue || 'Pronto compartiremos el lugar'}</p>{httpUrl(c.map_url) && <a className={s.button} href={httpUrl(c.map_url)} target="_blank" rel="noreferrer">Cómo llegar ↗</a>}</section>
      {c.itinerary && <section className={s.section} data-section="itinerary" data-reveal><p>EL GRAN DÍA</p><h2>Itinerario</h2><ol className={s.timeline}>{c.itinerary.split('\n').filter(Boolean).map((line, index) => <li key={index}>{line}</li>)}</ol></section>}
      {c.dress_code && <section className={s.section} data-section="dress" data-reveal><p>VESTIMENTA</p><h2>Dress code</h2><p className={s.prose}>{c.dress_code}</p></section>}
      {(c.bank_alias || c.bank_cbu || event.plan_id === 'full') && <section className={s.section} data-section="gifts" data-reveal><p>MESA DE REGALOS</p><h2>Con todo nuestro amor</h2><p>Tu presencia es nuestro mayor regalo.</p>
        {(c.bank_alias || c.bank_cbu) && <div className={s.bank}><p>{c.bank_holder} · {c.bank_name}</p>{c.bank_alias && <p>Alias: <strong>{c.bank_alias}</strong> <button type="button" onClick={() => copy(c.bank_alias)}>Copiar alias</button></p>}{c.bank_cbu && <p>CBU / CVU: <strong>{c.bank_cbu}</strong> <button type="button" onClick={() => copy(c.bank_cbu)}>Copiar CBU</button></p>}</div>}
        {event.plan_id === 'full' && <details ref={giftRef} onToggle={e => { if (e.currentTarget.open) void loadGifts() }}><summary className={s.button}>Ver lista de regalos</summary>
          <button type="button" className={s.close} onClick={() => { if (giftRef.current) giftRef.current.open = false }}>← Cerrar lista y volver</button>
          <p role="status">{giftMessage}</p><div className={s.giftGrid}>{gifts.map(gift => <div key={gift.id} className={s.gift}>
            {httpUrl(gift.image_url) && <img src={httpUrl(gift.image_url)} alt={gift.name} loading="lazy" />}<h3>{gift.name}</h3><p>{gift.description}</p><p>{gift.price_range}</p>
            {gift.status === 'available' ? <>{httpUrl(gift.store_url) && <a href={httpUrl(gift.store_url)} target="_blank" rel="noreferrer">Ver en tienda ↗</a>}
              <form onSubmit={e => reserve(e, gift)}><label>Tu nombre<input name="name" required minLength={2} maxLength={120} /></label><button className={s.button} disabled={giftBusy === gift.id}>{giftBusy === gift.id ? 'Reservando…' : 'Reservar regalo'}</button></form>
            </> : <strong>✓ {gift.status === 'delivered' ? 'Ya regalado' : 'Reservado'}</strong>}
          </div>)}</div>
        </details>}
      </section>}
      <section id="asistencia" className={s.section} data-section="rsvp" data-reveal><p>¿NOS ACOMPAÑÁS?</p><h2>Confirmá tu asistencia</h2>{c.deadline && <p>Confirmá antes del {c.deadline.split('-').reverse().join('/')}</p>}
        {!rsvpDone && <form className={s.rsvp} onSubmit={submit}>
          <label>Nombre y apellido<input name="name" required minLength={2} maxLength={120} autoComplete="name" /></label>
          <label>¿Asistís?<select value={status} onChange={e => setStatus(e.target.value)}><option value="confirmed">Sí, voy a estar</option><option value="declined">No voy a poder</option></select></label>
          {status === 'confirmed' && <label>Cantidad de personas<input name="partySize" type="number" min="1" max="20" defaultValue="1" required /></label>}
          <label>Mensaje (opcional)<textarea name="notes" maxLength={500} /></label>
          <button className={s.button} disabled={sending || (!preview && event.plan_id === 'whatsapp' && !c.whatsapp)}>{sending ? 'Guardando…' : event.plan_id === 'whatsapp' ? 'Confirmar por WhatsApp' : 'Guardar mi respuesta'}</button>
        </form>}
        <p role="status" className={s.feedback}>{message}</p>
      </section>
      {httpUrl(c.album_url) && <section className={s.section} data-section="album" data-reveal><p>UN RECUERDO COMPARTIDO</p><h2>Nuestro álbum</h2><p>{c.album_message || 'Compartí tus fotos y videos del gran día.'}</p><a href={httpUrl(c.album_url)} target="_blank" rel="noreferrer" className={s.button}>Abrir álbum ↗</a></section>}
      <footer className={s.section} data-section="footer" data-reveal><span className={s.ornament} aria-hidden="true">{theme.symbol}</span><h2>{event.event_name}</h2><p>{date}</p><a href="#celebracion">↑ Volver al inicio</a></footer>
    </div>}
  </article>
}
