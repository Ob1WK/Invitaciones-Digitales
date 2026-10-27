import Link from 'next/link'
import { listClients } from '@/lib/data'
import { db } from '@/lib/db'
import { getCatalog } from '@/lib/checkout'
import { PLANS, money, paymentState } from '@/lib/catalog'
import Icon from '@/components/ui/Icon'
import s from '@/components/panel/panel.module.css'
import ClientActions from './clientes/ClientActions'
import { heardLabel } from '@/lib/origin'

// Embudo de los últimos 30 días y actividad de la última semana. Si falta aplicar 004-crecimiento.sql, el bloque no se muestra.
async function loadActivity() {
  try {
    const [row] = await db<{ registrations: number; ordered: number; reported: number; approved: number; opened: number; responses: number }[]>`
      SELECT
        (SELECT count(*) FROM accounts WHERE role = 'client' AND NOT is_sandbox AND created_at > now() - interval '30 days')::int AS registrations,
        (SELECT count(*) FROM accounts WHERE role = 'client' AND NOT is_sandbox AND created_at > now() - interval '30 days' AND payment_status <> 'draft')::int AS ordered,
        (SELECT count(*) FROM accounts WHERE role = 'client' AND NOT is_sandbox AND created_at > now() - interval '30 days' AND payment_reported_at IS NOT NULL)::int AS reported,
        (SELECT count(*) FROM accounts WHERE role = 'client' AND NOT is_sandbox AND created_at > now() - interval '30 days' AND payment_status = 'approved')::int AS approved,
        (SELECT count(*) FROM guests WHERE last_viewed_at > now() - interval '7 days')::int AS opened,
        (SELECT count(*) FROM guests WHERE responded_at > now() - interval '7 days')::int AS responses`
    return row
  } catch { return null }
}

type OriginRow = { label: string; registrations: number; paid: number }

// Registros de los últimos 30 días por canal y por respuesta a "¿Cómo nos conociste?". Sin 006-origen-y-contacto.sql no se muestra.
async function loadOrigins() {
  try {
    const [channels, heard] = await Promise.all([
      db<OriginRow[]>`
        SELECT COALESCE(signup_source || COALESCE(' · ' || signup_campaign, ''), signup_referrer, 'Directo o sin dato') AS label,
          count(*)::int AS registrations, count(*) FILTER (WHERE payment_status = 'approved')::int AS paid
        FROM accounts WHERE role = 'client' AND NOT is_sandbox AND created_at > now() - interval '30 days'
        GROUP BY 1 ORDER BY 2 DESC, 1 LIMIT 12`,
      db<OriginRow[]>`
        SELECT COALESCE(signup_heard, '') AS label,
          count(*)::int AS registrations, count(*) FILTER (WHERE payment_status = 'approved')::int AS paid
        FROM accounts WHERE role = 'client' AND NOT is_sandbox AND created_at > now() - interval '30 days'
        GROUP BY 1 ORDER BY 2 DESC, 1`,
    ])
    return { channels: [...channels], heard: heard.map(row => ({ ...row, label: heardLabel(row.label) ?? 'No respondió' })) }
  } catch { return null }
}

function OriginTable({ title, rows }: { title: string; rows: OriginRow[] }) {
  return <div className={s.tableWrap}>
    <table className={s.table}>
      <thead><tr><th>{title}</th><th className={s.num}>Registros</th><th className={s.num}>Pagaron</th></tr></thead>
      <tbody>{rows.map(row => <tr key={row.label}><td>{row.label}</td><td className={s.num}>{row.registrations}</td><td className={s.num}>{row.paid}</td></tr>)}</tbody>
    </table>
  </div>
}

export default async function AdminPage() {
  const [clients, catalog, activity, origins] = await Promise.all([listClients(), getCatalog(), loadActivity(), loadOrigins()])
  const approved = clients.filter(c => c.payment_status === 'approved')
  const reported = clients.filter(c => c.payment_status === 'pending' && c.payment_reported_at)
  const upgrades = clients.filter(c => c.upgrade_plan_id && c.upgrade_reported_at)
  const waiting = clients.filter(c => c.payment_status === 'pending' && !c.payment_reported_at)
  const revenue = approved.reduce((total, c) => total + Number(c.quoted_price || 0), 0)
  const settingsMissing = catalog.plans.some(p => !p.price) || !catalog.bank?.holder || !(catalog.bank.alias || catalog.bank.cbu)

  return (
    <div className={s.page}>
      <header className={s.pageHeader}>
        <div>
          <p className={s.eyebrow}>Administración</p>
          <h1 className={s.pageTitle}>Resumen</h1>
          <p className={s.pageSubtitle}>{reported.length ? `Tenés ${reported.length} ${reported.length === 1 ? 'pago avisado' : 'pagos avisados'} para revisar.` : 'No hay pagos pendientes de revisión.'}</p>
        </div>
        <div className={s.headerActions}><Link href="/admin/clientes/nuevo" className={s.btnPrimary}><Icon name="plus" size={16} />Nuevo cliente</Link></div>
      </header>

      {settingsMissing && <Link href="/admin/configuracion" className={s.formNotice} style={{ textDecoration: 'none' }}>
        <Icon name="alert" />
        <span><strong>Faltan precios o datos de transferencia.</strong> Mientras tanto los clientes no pueden hacer pedidos. Completalos en Precios y cobros →</span>
      </Link>}

      <div className={s.stats}>
        <div className={s.stat}><span className={s.statLabel}>Clientes</span><span className={s.statValue}>{clients.length}</span></div>
        <div className={s.stat} data-tone="green"><span className={s.statLabel}>Habilitadas</span><span className={s.statValue}>{approved.length}</span></div>
        <div className={s.stat} data-tone="amber"><span className={s.statLabel}>Por revisar</span><span className={s.statValue}>{reported.length}</span><span className={s.statHint}>{waiting.length} esperando transferencia{upgrades.length ? ` · ${upgrades.length} mejora${upgrades.length === 1 ? '' : 's'}` : ''}</span></div>
        <div className={s.stat}><span className={s.statLabel}>Ingresos confirmados</span><span className={s.statValue} style={{ fontSize: '1.5rem' }}>{money(revenue)}</span></div>
      </div>

      {activity && <section className={s.card} aria-labelledby="funnel-title">
        <div className={s.cardHeader}><div><h2 id="funnel-title" className={s.cardTitle}>Embudo de los últimos 30 días</h2><p className={s.cardDesc}>Dónde se queda la gente entre el registro y el pago.</p></div></div>
        <div className={s.stats}>
          <div className={s.stat}><span className={s.statLabel}>Registros</span><span className={s.statValue}>{activity.registrations}</span></div>
          <div className={s.stat}><span className={s.statLabel}>Hicieron el pedido</span><span className={s.statValue}>{activity.ordered}</span><span className={s.statHint}>{activity.registrations ? Math.round(activity.ordered / activity.registrations * 100) : 0}% de los registros</span></div>
          <div className={s.stat}><span className={s.statLabel}>Avisaron el pago</span><span className={s.statValue}>{activity.reported}</span></div>
          <div className={s.stat} data-tone="green"><span className={s.statLabel}>Habilitados</span><span className={s.statValue}>{activity.approved}</span></div>
        </div>
        <p className={s.hint} style={{ marginTop: 14 }}>Última semana: {activity.opened} invitaciones personales abiertas y {activity.responses} respuestas de invitados.</p>
      </section>}

      {origins && origins.channels.length > 0 && <section className={s.card} aria-labelledby="origins-title">
        <div className={s.cardHeader}><div><h2 id="origins-title" className={s.cardTitle}>De dónde llegan los registros</h2><p className={s.cardDesc}>Últimos 30 días. El canal sale de los enlaces con utm_source o del sitio desde el que llegaron.</p></div></div>
        <div className={s.grid2}>
          <OriginTable title="Canal" rows={origins.channels} />
          <OriginTable title="Cómo nos conocieron" rows={origins.heard} />
        </div>
      </section>}

      {upgrades.length > 0 && <section className={`${s.card} ${s.highlight}`} aria-labelledby="upgrades-title">
        <div className={s.cardHeader}><div><h2 id="upgrades-title" className={s.cardTitle}>Mejoras de plan para revisar</h2><p className={s.cardDesc}>Verificá la transferencia de la diferencia y aprobá desde la ficha del cliente.</p></div></div>
        <div className={s.tableWrap}>
          <table className={s.table}>
            <thead><tr><th>Cliente</th><th>Pasa a</th><th>Diferencia</th><th>Referencia</th></tr></thead>
            <tbody>{upgrades.map(c => <tr key={c.id}>
              <td className={s.primaryCell}><Link href={`/admin/clientes/${c.id}`} className={s.rowLink}>{c.full_name || c.email}</Link></td>
              <td>{PLANS.find(p => p.id === c.upgrade_plan_id)?.name}</td>
              <td className={s.num}>{c.upgrade_price ? money(c.upgrade_price) : '—'}</td>
              <td>{c.upgrade_reference}</td>
            </tr>)}</tbody>
          </table>
        </div>
      </section>}

      {reported.length > 0 && <section className={`${s.card} ${s.highlight}`} aria-labelledby="review-title">
        <div className={s.cardHeader}><div><h2 id="review-title" className={s.cardTitle}>Pagos para revisar</h2><p className={s.cardDesc}>Verificá la transferencia en tu banco antes de habilitar.</p></div></div>
        <div className={s.tableWrap}>
          <table className={s.table}>
            <thead><tr><th>Cliente</th><th>Importe</th><th>Referencia</th><th>Avisó</th><th><span className="sr-only">Acciones</span></th></tr></thead>
            <tbody>{reported.map(c => <tr key={c.id}>
              <td className={s.primaryCell}><Link href={`/admin/clientes/${c.id}`} className={s.rowLink}>{c.full_name || c.email}</Link><span className={s.cellSub}>{PLANS.find(p => p.id === c.plan_id)?.name}</span></td>
              <td className={s.num}>{c.quoted_price ? money(c.quoted_price) : '—'}</td>
              <td>{c.payment_reference}</td>
              <td className={s.num}>{c.payment_reported_at ? new Date(c.payment_reported_at).toLocaleDateString('es-AR', { day: 'numeric', month: 'short' }) : '—'}</td>
              <td><ClientActions client={c} compact allowDelete={false} /></td>
            </tr>)}</tbody>
          </table>
        </div>
      </section>}

      <section className={s.card} aria-labelledby="recent-title">
        <div className={s.cardHeader}>
          <div><h2 id="recent-title" className={s.cardTitle}>Clientes recientes</h2></div>
          <Link href="/admin/clientes" className={`${s.btnGhost} ${s.sm}`}>Ver todos<Icon name="arrowRight" size={15} /></Link>
        </div>
        {clients.length > 0 ? <div className={s.tableWrap}>
          <table className={s.table}>
            <thead><tr><th>Cliente</th><th>Plan</th><th>Alta</th><th>Estado</th></tr></thead>
            <tbody>{clients.slice(0, 6).map(c => {
              const state = paymentState(c)
              return <tr key={c.id}>
                <td className={s.primaryCell}><Link href={`/admin/clientes/${c.id}`} className={s.rowLink}>{c.full_name || 'Sin nombre'}</Link><span className={s.cellSub}>{c.email}</span></td>
                <td>{PLANS.find(p => p.id === c.plan_id)?.name || '—'}</td>
                <td className={s.num}>{new Date(c.created_at).toLocaleDateString('es-AR', { day: 'numeric', month: 'short', year: 'numeric' })}</td>
                <td><span className={s.badge} data-tone={state.tone}>{state.label}</span></td>
              </tr>
            })}</tbody>
          </table>
        </div> : <div className={s.empty}><span className={s.emptyIcon}><Icon name="users" size={26} /></span><h3>Todavía no hay clientes</h3><p>Compartí el sitio para recibir los primeros registros.</p></div>}
      </section>
    </div>
  )
}
