import Link from 'next/link'
import { redirect } from 'next/navigation'
import { getSession } from '@/lib/auth/session'
import { db } from '@/lib/db'
import { getClient, getEventForClient } from '@/lib/data'
import { getCatalog } from '@/lib/checkout'
import { PLANS, hasFeature } from '@/lib/catalog'
import Icon from '@/components/ui/Icon'
import Countdown from '@/components/panel/Countdown'
import s from '@/components/panel/panel.module.css'
import CopyInviteLink from './CopyInviteLink'
import Checkout from './Checkout'
import VerifyEmailBanner from './VerifyEmailBanner'
import InviteQr from './InviteQr'
import PlanCard from './PlanCard'
import { deletionDate, formatDay, todayAR, RETENTION_DAYS } from '@/lib/lifecycle'

const DEFAULT_EVENT_NAME = 'Nuestra celebración'

export default async function DashboardPage({ searchParams }: { searchParams: Promise<{ verificado?: string }> }) {
  const { verificado } = await searchParams
  const user = await getSession()
  if (!user || user.role !== 'client') redirect('/login')
  const [event, client] = await Promise.all([getEventForClient(user.userId), getClient(user.userId)])
  if (!client) redirect('/login')
  const catalog = await getCatalog()
  if (user.payment_status !== 'approved') {
    // Borrador: el cliente ya puede armar la invitación; acá elige el plan y paga cuando quiere publicarla.
    const content = event?.content ?? {}
    const edited = !!event && (event.event_name !== DEFAULT_EVENT_NAME || !!event.event_date || !!event.venue || !!content.message || !!content.photo_url)
    return <Checkout account={client} catalog={catalog} design={{ theme: event?.template_id ?? 'boho', opening: content.opening_style ?? 'envelope', edited }} />
  }

  const showGuests = hasFeature(user.plan_id, 'guests') && event?.event_type !== 'gift_list'
  const showGifts = hasFeature(user.plan_id, 'gifts') && event?.event_type !== 'invitation'
  const [[guests], [gifts]] = await Promise.all([
    showGuests && event ? db<{ total: number; people: number; confirmed: number; pending: number; declined: number }[]>`
      SELECT count(*)::int AS total,
        COALESCE(sum(party_size) FILTER (WHERE rsvp_status = 'confirmed'), 0)::int AS people,
        count(*) FILTER (WHERE rsvp_status = 'confirmed')::int AS confirmed,
        count(*) FILTER (WHERE rsvp_status = 'pending')::int AS pending,
        count(*) FILTER (WHERE rsvp_status = 'declined')::int AS declined
      FROM guests WHERE event_id = ${event.id}` : [null],
    showGifts && event ? db<{ total: number; available: number; reserved: number; delivered: number }[]>`
      SELECT count(*)::int AS total,
        count(*) FILTER (WHERE status = 'available')::int AS available,
        count(*) FILTER (WHERE status = 'reserved')::int AS reserved,
        count(*) FILTER (WHERE status = 'delivered')::int AS delivered
      FROM gifts WHERE event_id = ${event.id}` : [null],
  ])

  const c = event?.content ?? {}
  const firstName = client.full_name?.trim().split(' ')[0]
  const eventDate = event?.event_date ? new Date(event.event_date.slice(0, 10) + 'T' + (c.time || '12:00') + ':00-03:00') : null
  const target = eventDate && !Number.isNaN(eventDate.getTime()) ? eventDate.getTime() : 0
  const dateLabel = eventDate && target ? eventDate.toLocaleDateString('es-AR', { timeZone: 'America/Argentina/Buenos_Aires', weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) : null

  const checklist = [
    { done: !!event && event.event_name !== DEFAULT_EVENT_NAME, label: 'Nombres o título del evento', section: 'basico' },
    { done: !!event?.event_date, label: 'Fecha y hora', section: 'basico' },
    { done: !!event?.venue, label: 'Lugar de la celebración', section: 'basico' },
    { done: !!c.message, label: 'Mensaje de bienvenida', section: 'contenido' },
    { done: !!c.photo_url, label: 'Foto de portada', section: 'multimedia' },
    { done: !!c.map_url, label: 'Mapa para llegar', section: 'basico' },
    ...(user.plan_id === 'whatsapp' ? [{ done: !!c.whatsapp, label: 'WhatsApp para confirmaciones', section: 'confirmaciones' }] : [{ done: !!c.deadline, label: 'Fecha límite para confirmar', section: 'confirmaciones' }]),
  ]
  // Ciclo de vida: la invitación se elimina 30 días después de la fecha del evento.
  const removeOn = deletionDate(event?.event_date ?? null)
  const daysToRemoval = removeOn ? Math.round((Date.parse(removeOn) - Date.parse(todayAR())) / 86400000) : null
  const completed = checklist.filter(item => item.done).length
  const progress = Math.round(completed / checklist.length * 100)
  const capacityPct = event?.max_capacity && guests ? Math.round(guests.people / event.max_capacity * 100) : null

  return (
    <div className={s.page}>
      <header className={s.pageHeader}>
        <div>
          <p className={s.eyebrow}>Plan {PLANS.find(p => p.id === user.plan_id)?.name}</p>
          <h1 className={s.pageTitle}>{firstName ? `Hola, ${firstName}` : 'Te damos la bienvenida'}</h1>
          <p className={s.pageSubtitle}>{dateLabel ? `Tu evento es el ${dateLabel}.` : 'Elegí la fecha de tu evento desde el editor para activar la cuenta regresiva.'}</p>
        </div>
        <div className={s.headerActions}>
          <Link href="/dashboard/editar" className={s.btnPrimary}><Icon name="edit" size={16} />Editar invitación</Link>
        </div>
      </header>

      {!user.email_verified_at && <VerifyEmailBanner email={user.email} />}
      {verificado === '1' && <p className={s.formNotice} role="status"><Icon name="check" /><span><strong>¡Email confirmado!</strong> Ya te vamos a avisar de las novedades de tu invitación.</span></p>}
      {verificado === '0' && <p className={s.formError} role="alert"><Icon name="alert" size={16} />El enlace de confirmación venció o ya se usó. Podés pedir uno nuevo desde el aviso de arriba.</p>}
      {removeOn && daysToRemoval !== null && daysToRemoval <= 14 && <p className={s.formNotice} role="status"><Icon name="alert" /><span><strong>{daysToRemoval >= 0 ? `Tu invitación se elimina el ${formatDay(removeOn)}` : 'Tu invitación se está por eliminar'}.</strong> Exportá tu lista de invitados desde <Link href="/dashboard/invitados">Invitados</Link> si querés conservarla.</span></p>}

      <div className={s.grid2}>
        <section className={`${s.card} ${s.highlight}`} aria-labelledby="share-title">
          <div className={s.cardHeader}>
            <div><h2 id="share-title" className={s.cardTitle}>Tu invitación está publicada</h2><p className={s.cardDesc}>Compartí este enlace con tus invitados. Cada cambio que guardes se ve al instante.</p></div>
          </div>
          {event?.slug && <><CopyInviteLink slug={event.slug} eventName={event.event_name} /><InviteQr slug={event.slug} /></>}
          <p className={s.hint} style={{ marginTop: 12 }}>{removeOn ? `Se mantiene publicada hasta el ${formatDay(removeOn)} (${RETENTION_DAYS} días después de tu evento). Después se elimina junto con tus invitados y regalos.` : `Se mantiene publicada hasta ${RETENTION_DAYS} días después de la fecha de tu evento. Después se elimina junto con tus invitados y regalos.`}</p>
        </section>

        <section className={s.card} aria-labelledby="countdown-title">
          <div className={s.cardHeader}>
            <div><h2 id="countdown-title" className={s.cardTitle}>Cuenta regresiva</h2>
              <p className={s.cardDesc}>{target ? 'Tiempo restante hasta la celebración.' : 'Aparece cuando cargues la fecha del evento.'}</p></div>
            <Icon name="calendar" size={22} className={s.navTrail} />
          </div>
          {target ? <Countdown target={target} /> : <Link href="/dashboard/editar#basico" className={`${s.btnSoft} ${s.sm}`}>Cargar fecha</Link>}
        </section>
      </div>

      <PlanCard planId={user.plan_id ?? ''} paid={client.quoted_price}
        prices={Object.fromEntries(catalog.plans.map(item => [item.id, item.price === null ? null : Number(item.price)]))}
        bank={catalog.bank ?? null}
        upgrade={client.upgrade_plan_id && client.upgrade_price ? { plan_id: client.upgrade_plan_id, price: client.upgrade_price, reported_at: client.upgrade_reported_at, reference: client.upgrade_reference } : null} />

      {progress < 100 && <section className={s.card} aria-labelledby="checklist-title">
        <div className={s.cardHeader}>
          <div><h2 id="checklist-title" className={s.cardTitle}>Completá tu invitación</h2><p className={s.cardDesc}>{completed} de {checklist.length} pasos listos. Tus invitados verán una invitación más completa.</p></div>
          <span className={s.badge} data-tone="gold">{progress}%</span>
        </div>
        <div className={s.progressTrack} style={{ marginBottom: 12 }}><div className={s.progressFill} style={{ width: `${progress}%` }} /></div>
        <div className={s.checklist}>
          {checklist.map(item => <Link key={item.label} href={`/dashboard/editar#${item.section}`} className={s.checkItem} data-done={item.done || undefined}>
            <span className={s.checkMark}><Icon name="check" size={14} /></span><span>{item.label}</span><Icon name="arrowRight" size={16} />
          </Link>)}
        </div>
      </section>}

      {guests && <section className={s.card} aria-labelledby="guests-title">
        <div className={s.cardHeader}>
          <div><h2 id="guests-title" className={s.cardTitle}>Confirmaciones</h2><p className={s.cardDesc}>Las respuestas de tu invitación llegan acá automáticamente.</p></div>
          <Link href="/dashboard/invitados" className={`${s.btnGhost} ${s.sm}`}>Ver invitados<Icon name="arrowRight" size={15} /></Link>
        </div>
        <div className={s.stats}>
          <div className={s.stat}><span className={s.statLabel}>Respuestas</span><span className={s.statValue}>{guests.total}</span></div>
          <div className={s.stat} data-tone="green"><span className={s.statLabel}>Personas que asisten</span><span className={s.statValue}>{guests.people}</span><span className={s.statHint}>{guests.confirmed} {guests.confirmed === 1 ? 'confirmación' : 'confirmaciones'}</span></div>
          <div className={s.stat} data-tone="amber"><span className={s.statLabel}>Sin respuesta</span><span className={s.statValue}>{guests.pending}</span></div>
          <div className={s.stat} data-tone="red"><span className={s.statLabel}>No asisten</span><span className={s.statValue}>{guests.declined}</span></div>
        </div>
        {event?.max_capacity && capacityPct !== null && <div className={s.progress} style={{ marginTop: 20 }}>
          <div className={s.progressInfo}><span>{guests.people} de {event.max_capacity} lugares ocupados</span><b>{capacityPct}%</b></div>
          <div className={s.progressTrack}><div className={s.progressFill} style={{ width: `${Math.min(capacityPct, 100)}%` }} /></div>
          <p className={s.hint}>{event.max_capacity - guests.people > 0 ? `Quedan ${event.max_capacity - guests.people} lugares disponibles.` : 'Se completó la capacidad. Las nuevas confirmaciones quedarán bloqueadas.'}</p>
        </div>}
      </section>}

      {gifts && <section className={s.card} aria-labelledby="gifts-title">
        <div className={s.cardHeader}>
          <div><h2 id="gifts-title" className={s.cardTitle}>Lista de regalos</h2><p className={s.cardDesc}>Tus invitados reservan desde la invitación y cada regalo se reserva una sola vez.</p></div>
          <Link href="/dashboard/regalos" className={`${s.btnGhost} ${s.sm}`}>Gestionar regalos<Icon name="arrowRight" size={15} /></Link>
        </div>
        <div className={s.stats}>
          <div className={s.stat}><span className={s.statLabel}>En la lista</span><span className={s.statValue}>{gifts.total}</span></div>
          <div className={s.stat} data-tone="amber"><span className={s.statLabel}>Disponibles</span><span className={s.statValue}>{gifts.available}</span></div>
          <div className={s.stat}><span className={s.statLabel}>Reservados</span><span className={s.statValue}>{gifts.reserved}</span></div>
          <div className={s.stat} data-tone="green"><span className={s.statLabel}>Entregados</span><span className={s.statValue}>{gifts.delivered}</span></div>
        </div>
      </section>}
    </div>
  )
}
