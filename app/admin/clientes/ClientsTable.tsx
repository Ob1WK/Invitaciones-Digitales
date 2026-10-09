'use client'

import { useState } from 'react'
import Link from 'next/link'
import styles from '../admin.module.css'
import type { ClientRecord } from '@/lib/data'
import { PLANS, money } from '@/lib/catalog'
import { request } from '@/lib/request'


export default function ClientsTable({ clients }: { clients: ClientRecord[] }) {
  const [list, setList] = useState(clients)
  const [loading, setLoading] = useState<string | null>(null)

  async function toggleActive(id: string, current: boolean) {
    setLoading(id)
    const res = await request(`/api/admin/clients/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ payment_status: current ? 'suspended' : 'approved' }),
    })
    if (!res.ok) { setLoading(null); return }
    setList(l => l.map(c => c.id === id ? { ...c, payment_status: current ? 'suspended' : 'approved' } : c))
    setLoading(null)
  }

  async function deleteClient(id: string, name: string | null, email: string) {
    const label = name?.trim() ? `${name} (${email})` : email
    const ok = confirm(`¿Eliminar cliente ${label}?\nEsta acción no se puede deshacer.`)
    if (!ok) return

    setLoading(id)
    const res = await request(`/api/admin/clients/${id}`, { method: 'DELETE' })
    if (!res.ok) {
      setLoading(null)
      return
    }

    setList((l) => l.filter((c) => c.id !== id))
    setLoading(null)
  }

  if (list.length === 0) {
    return (
      <div className={styles.empty}>
        <p>No hay clientes todavía.</p>
      </div>
    )
  }

  return (
    <div className={styles.tableWrap}>
      <table className={styles.table}>
        <thead>
          <tr>
            <th>Nombre</th>
            <th>Email</th>
            <th>Evento</th>
            <th>Plan / Importe</th>
            <th>Transferencia</th>
            <th>Estado</th>
            <th>Acciones</th>
          </tr>
        </thead>
        <tbody>
          {list.map(client => {
            const event = client.events?.[0]
            return (
              <tr key={client.id}>
                <td>
                  <Link href={`/admin/clientes/${client.id}`} className={styles.clientLink}>
                    {client.full_name || '—'}
                  </Link>
                </td>
                <td className={styles.tdEmail}>{client.email}</td>
                <td>{event?.event_name || '—'}</td>
                <td>
                  {PLANS.find(p => p.id === client.plan_id)?.name || 'Sin elegir'}
                  {client.quoted_price && <p>{money(client.quoted_price)}</p>}
                </td>
                <td>
                  {client.payment_reference || 'Sin aviso'}
                </td>
                <td>
                  <span className={client.payment_status === 'approved' ? styles.badgeActive : styles.badgeInactive}>
                    {{ draft: 'Sin pedido', pending: 'Pago pendiente', approved: 'Habilitada', suspended: 'Suspendida' }[client.payment_status]}
                  </span>
                </td>
                <td className={styles.tdActions}>
                  <button
                    className={styles.actionBtn}
                    onClick={() => toggleActive(client.id, client.payment_status === 'approved')}
                    disabled={loading === client.id || !client.plan_id}
                  >
                    {client.payment_status === 'approved' ? 'Suspender invitación' : 'Confirmar pago y habilitar'}
                  </button>
                  <Link href={`/admin/clientes/${client.id}`} className={styles.actionBtnPrimary}>
                    Gestionar
                  </Link>
                  <button
                    className={styles.deleteBtnSmall}
                    onClick={() => deleteClient(client.id, client.full_name, client.email)}
                    disabled={loading === client.id}
                  >
                    Eliminar
                  </button>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
