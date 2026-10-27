import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { getClient } from '@/lib/data'
import { db } from '@/lib/db'
import { getPlanPrices } from '@/lib/checkout'
import { OPENINGS, PLANS, THEMES, money, paymentState } from '@/lib/catalog'
import { heardLabel } from '@/lib/origin'
import Icon from '@/components/ui/Icon'
import s from '@/components/panel/panel.module.css'
import ClientActions from '../ClientActions'
import UpgradeActions from './UpgradeActions'
import ManualEnable from './ManualEnable'

export const metadata: Metadata = { title: 'Ficha de cliente' }

const formatDate = (value: string | null | undefined, withTime = false) => value
  ? new Date(value).toLocaleDateString('es-AR', { day: 'numeric', month: 'long', year: 'numeric', ...(withTime ? { hour: '2-digit', minute: '2-digit' } : {}) })
  : '—'

export default async function ClientDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound()
  const client = await getClient(id)
  if (!client) notFound()

  const event = client.events?.[0]
  const [counts] = event ? await db<{ guests: number; people: number; gifts: number; reserved: number }[]>`
    SELECT (SELECT count(*) FROM guests WHERE event_id = ${event.id})::int AS guests,
      (SELECT COALESCE(sum(party_size), 0) FROM guests WHERE event_id = ${event.id} AND rsvp_status = 'confirmed')::int AS people,
      (SELECT count(*) FROM gifts WHERE event_id = ${event.id})::int AS gifts,
      (SELECT count(*) FROM gifts WHERE event_id = ${event.id} AND status <> 'available')::int AS reserved` : [null]
  const plan = PLANS.find(p => p.id === client.plan_id)
  const theme = THEMES.find(t => t.id === event?.template_id)
  const opening = OPENINGS.find(o => o.id === event?.content?.opening_style)
  const state = paymentState(client)
  const published = client.payment_status === 'approved' && event?.slug
  const prices = client.payment_status === 'approved' ? null : await getPlanPrices()

  return (
    <div className={s.page}>
      <Link href="/admin/clientes" className={s.backLink}><Icon name="arrowLeft" size={15} />Clientes</Link>
      <header className={s.pageHeader}>
        <div>
          <span style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <span className={s.badge} data-tone={state.tone} style={{ width: 'fit-content' }}>{state.label}</span>
            {client.payment_status === 'approved' && client.payment_origin === 'gift' && <span className={s.badge} data-tone="gold" style={{ width: 'fit-content' }}>Regalo</span>}
            {client.payment_status === 'approved' && client.payment_origin === 'coupon' && <span className={s.badge} data-tone="gold" style={{ width: 'fit-content' }}>Gratis con cupón</span>}
            {client.is_sandbox && <span className={s.badge} style={{ width: 'fit-content' }}>Sandbox</span>}
          </span>
          <h1 className={s.pageTitle}>{client.full_name || client.email}</h1>
          <p className={s.pageSubtitle}>{client.email} · cliente desde el {formatDate(client.created_at)}</p>
        </div>
        <ClientActions client={client} afterDelete="/admin/clientes" />
      </header>

      {prices && <ManualEnable clientId={client.id} label={client.full_name || client.email} planId={client.plan_id} quotedPrice={client.quoted_price} prices={prices} />}

      {client.upgrade_plan_id && <section className={`${s.card} ${s.highlight}`} aria-labelledby="upgrade-title">
        <div className={s.cardHeader}><div><h2 id="upgrade-title" className={s.cardTitle}>Mejora de plan pendiente</h2>
          <p className={s.cardDesc}>De {plan?.name ?? '—'} a {PLANS.find(p => p.id === client.upgrade_plan_id)?.name} · diferencia {client.upgrade_price ? money(client.upgrade_price) : '—'}</p></div></div>
        <dl className={s.infoList}>
          <div><dt>Referencia</dt><dd>{client.upgrade_reference || 'Todavía no avisó el pago'}</dd></div>
          <div><dt>Aviso de pago</dt><dd>{formatDate(client.upgrade_reported_at, true)}</dd></div>
        </dl>
        <UpgradeActions clientId={client.id} reported={!!client.upgrade_reported_at} />
      </section>}

      {counts && <div className={s.stats}>
        <div className={s.stat}><span className={s.statLabel}>Respuestas</span><span className={s.statValue}>{counts.guests}</span></div>
        <div className={s.stat} data-tone="green"><span className={s.statLabel}>Personas confirmadas</span><span className={s.statValue}>{counts.people}</span></div>
        <div className={s.stat}><span className={s.statLabel}>Regalos</span><span className={s.statValue}>{counts.gifts}</span><span className={s.statHint}>{counts.reserved} reservados</span></div>
      </div>}

      <div className={s.grid2}>
        <section className={s.card} aria-labelledby="payment-title">
          <div className={s.cardHeader}><div><h2 id="payment-title" className={s.cardTitle}>Plan y pago</h2></div><Icon name="card" size={20} className={s.navTrail} /></div>
          <dl className={s.infoList}>
            <div><dt>Plan</dt><dd>{plan ? `${plan.name}` : 'Todavía no eligió'}</dd></div>
            <div><dt>Incluye</dt><dd>{plan?.detail ?? '—'}</dd></div>
            {client.coupon_code && client.list_price && <div><dt>Precio del plan</dt><dd>{money(client.list_price)}</dd></div>}
            {client.coupon_code && <div><dt>Cupón</dt><dd>{client.coupon_code}{client.discount_amount ? ` · −${money(client.discount_amount)}` : ''}</dd></div>}
            <div><dt>Importe</dt><dd>{client.quoted_price ? money(client.quoted_price) : '—'}{client.payment_status === 'approved' && client.payment_origin === 'gift' ? ' · regalo, sin cobro' : client.payment_status === 'approved' && client.payment_origin === 'coupon' ? ' · gratis con cupón' : ''}</dd></div>
            <div><dt>Referencia</dt><dd>{client.payment_reference || 'Sin aviso de pago'}</dd></div>
            <div><dt>Aviso de pago</dt><dd>{formatDate(client.payment_reported_at, true)}</dd></div>
          </dl>
        </section>

        <section className={s.card} aria-labelledby="event-title">
          <div className={s.cardHeader}><div><h2 id="event-title" className={s.cardTitle}>Invitación</h2></div>
            {published && <a href={`/${event.slug}`} target="_blank" rel="noreferrer" className={`${s.btnGhost} ${s.sm}`}><Icon name="external" size={14} />Abrir</a>}
          </div>
          {event ? <dl className={s.infoList}>
            <div><dt>Evento</dt><dd>{event.event_name}</dd></div>
            <div><dt>Fecha</dt><dd>{event.event_date ? formatDate(String(event.event_date).slice(0, 10) + 'T12:00:00') : '—'}</dd></div>
            <div><dt>Lugar</dt><dd>{event.venue || '—'}</dd></div>
            <div><dt>Enlace</dt><dd>{published ? <a href={`/${event.slug}`} target="_blank" rel="noreferrer">/{event.slug}</a> : <span>/{event.slug} <small className={s.cellSub}>(sin publicar)</small></span>}</dd></div>
            <div><dt>Diseño</dt><dd>{theme ? <><a href={`/temas/${theme.id}?apertura=${opening?.id ?? 'envelope'}`} target="_blank" rel="noreferrer">{theme.name}</a> · {opening?.name ?? 'Sobre clásico'}</> : '—'}</dd></div>
            <div><dt>Colores</dt><dd>
              {[event.primary_color ?? theme?.color, event.secondary_color ?? theme?.color].filter(Boolean).map((color, i) => <span key={i} className={s.swatch} style={{ background: color! }} title={color!} />)}
              <span className={s.cellSub} style={{ margin: 0 }}>{[event.primary_color, event.secondary_color].filter(Boolean).join(' · ') || 'Del tema'}</span>
            </dd></div>
          </dl> : <p className={s.cardDesc}>El cliente todavía no tiene una invitación creada.</p>}
        </section>

        <section className={s.card} aria-labelledby="origin-title">
          <div className={s.cardHeader}><div><h2 id="origin-title" className={s.cardTitle}>Origen</h2><p className={s.cardDesc}>Cómo llegó antes de crear la cuenta.</p></div><Icon name="sparkle" size={20} className={s.navTrail} /></div>
          <dl className={s.infoList}>
            <div><dt>Fuente</dt><dd>{client.signup_source || (client.signup_referrer ? 'Sitio externo' : 'Directo o sin dato')}</dd></div>
            {client.signup_medium && <div><dt>Medio</dt><dd>{client.signup_medium}</dd></div>}
            {client.signup_campaign && <div><dt>Campaña</dt><dd>{client.signup_source === 'invitacion'
              ? <a href={`/${client.signup_campaign}`} target="_blank" rel="noreferrer">/{client.signup_campaign}</a>
              : client.signup_campaign}</dd></div>}
            {client.signup_referrer && <div><dt>Sitio de origen</dt><dd>{client.signup_referrer}</dd></div>}
            {client.signup_landing && <div><dt>Primera página</dt><dd>{client.signup_landing}</dd></div>}
            <div><dt>Cómo nos conoció</dt><dd>{heardLabel(client.signup_heard) ?? 'No respondió'}</dd></div>
          </dl>
        </section>
      </div>
    </div>
  )
}
