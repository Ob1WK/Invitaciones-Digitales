import Link from 'next/link'
import { listClients } from '@/lib/data'
import { getCatalog } from '@/lib/checkout'
import { PLANS, money, paymentState } from '@/lib/catalog'
import Icon from '@/components/ui/Icon'
import s from '@/components/panel/panel.module.css'
import ClientActions from './clientes/ClientActions'

export default async function AdminPage() {
  const [clients, catalog] = await Promise.all([listClients(), getCatalog()])
  const approved = clients.filter(c => c.payment_status === 'approved')
  const reported = clients.filter(c => c.payment_status === 'pending' && c.payment_reported_at)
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
        <div className={s.stat} data-tone="amber"><span className={s.statLabel}>Por revisar</span><span className={s.statValue}>{reported.length}</span><span className={s.statHint}>{waiting.length} esperando transferencia</span></div>
        <div className={s.stat}><span className={s.statLabel}>Ingresos confirmados</span><span className={s.statValue} style={{ fontSize: '1.5rem' }}>{money(revenue)}</span></div>
      </div>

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
