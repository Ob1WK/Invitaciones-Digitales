'use client'

import { useDeferredValue, useState } from 'react'
import Link from 'next/link'
import type { ClientRecord } from '@/lib/data'
import { PLANS, money, paymentState } from '@/lib/catalog'
import Icon from '@/components/ui/Icon'
import s from '@/components/panel/panel.module.css'
import ClientActions from './ClientActions'

const FILTERS = [['all', 'Todos'], ['reported', 'Pago avisado'], ['pending', 'Esperando pago'], ['approved', 'Habilitadas'], ['draft', 'Sin pedido'], ['suspended', 'Suspendidas']] as const
type Filter = typeof FILTERS[number][0]

const stateKey = (c: ClientRecord): Filter => c.payment_status === 'pending' && c.payment_reported_at ? 'reported' : c.payment_status as Filter

export default function ClientsTable({ clients }: { clients: ClientRecord[] }) {
  const [list, setList] = useState(clients)
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState<Filter>(() => clients.some(c => stateKey(c) === 'reported') ? 'reported' : 'all')
  const query = useDeferredValue(search.trim().toLowerCase())

  const counts = Object.fromEntries(FILTERS.map(([id]) => [id, id === 'all' ? list.length : list.filter(c => stateKey(c) === id).length])) as Record<Filter, number>
  const visible = list.filter(c => (filter === 'all' || stateKey(c) === filter) &&
    (!query || [c.full_name, c.email, c.events?.[0]?.event_name, c.payment_reference, c.signup_source, c.signup_campaign, c.signup_referrer].some(v => v?.toLowerCase().includes(query))))

  const update = (id: string) => (patch: Partial<ClientRecord> | null) =>
    setList(l => patch ? l.map(c => c.id === id ? { ...c, ...patch } : c) : l.filter(c => c.id !== id))

  if (list.length === 0) {
    return <div className={s.empty}>
      <span className={s.emptyIcon}><Icon name="users" size={26} /></span>
      <h3>Todavía no hay clientes</h3>
      <p>Cuando alguien se registre desde el sitio aparecerá acá. También podés crear una cuenta manualmente.</p>
      <Link href="/admin/clientes/nuevo" className={`${s.btnSoft} ${s.sm}`}><Icon name="plus" size={15} />Nuevo cliente</Link>
    </div>
  }

  return (
    <section className={s.card}>
      <div className={s.toolbar} style={{ marginBottom: 14 }}>
        <div className={`${s.inputGroup} ${s.search}`}>
          <Icon name="search" size={16} />
          <input className={s.input} type="search" placeholder="Buscar por nombre, email, evento, referencia u origen" aria-label="Buscar clientes" value={search} onChange={e => setSearch(e.target.value)} />
        </div>
      </div>
      <div className={s.chips} role="group" aria-label="Filtrar por estado" style={{ marginBottom: 14 }}>
        {FILTERS.filter(([id]) => id === 'all' || counts[id] > 0).map(([id, label]) => <button key={id} type="button" className={s.chip} aria-pressed={filter === id} onClick={() => setFilter(id)}>{label} <b>{counts[id]}</b></button>)}
      </div>

      {visible.length === 0 ? <div className={s.empty}><h3>Sin resultados</h3><p>Probá con otra búsqueda o filtro.</p>
        <button type="button" className={`${s.btnGhost} ${s.sm}`} onClick={() => { setSearch(''); setFilter('all') }}>Ver todos</button></div>
      : <div className={s.tableWrap}>
        <table className={`${s.table} ${s.stack}`}>
          <thead><tr><th>Cliente</th><th>Evento</th><th>Plan</th><th>Transferencia</th><th>Estado</th><th><span className="sr-only">Acciones</span></th></tr></thead>
          <tbody>
            {visible.map(client => {
              const event = client.events?.[0]
              const state = paymentState(client)
              return (
                <tr key={client.id}>
                  <td className={s.primaryCell}>
                    <Link href={`/admin/clientes/${client.id}`} className={s.rowLink}>{client.full_name || 'Sin nombre'}</Link>
                    <span className={s.cellSub}>{client.email}</span>
                  </td>
                  <td data-optional>{event?.event_name || '—'}</td>
                  <td>{PLANS.find(p => p.id === client.plan_id)?.name || '—'}{client.quoted_price && <span className={s.cellSub}>{money(client.quoted_price)}{client.coupon_code ? ` · cupón ${client.coupon_code}` : ''}</span>}</td>
                  <td style={{ maxWidth: 220 }} data-optional>{client.payment_status === 'approved' && client.payment_origin === 'gift' ? <span className={s.cellSub}>Regalo, sin cobro</span> : client.payment_status === 'approved' && client.payment_origin === 'coupon' ? <span className={s.cellSub}>Gratis con cupón</span> : client.payment_reference ? <span title={client.payment_reference}>{client.payment_reference.length > 40 ? client.payment_reference.slice(0, 40) + '…' : client.payment_reference}</span> : <span className={s.cellSub}>Sin aviso</span>}</td>
                  <td><span className={s.badge} data-tone={state.tone}>{state.label}</span></td>
                  <td><div className={s.cellActions}>
                    <ClientActions client={client} compact onChange={update(client.id)} />
                    <Link href={`/admin/clientes/${client.id}`} className={s.iconBtn} aria-label={`Ver ficha de ${client.full_name || client.email}`} title="Ver ficha"><Icon name="arrowRight" size={16} /></Link>
                  </div></td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>}
    </section>
  )
}
