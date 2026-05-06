'use client'

import { useState } from 'react'
import Link from 'next/link'
import styles from '../admin.module.css'

type Client = {
  id: string
  email: string
  full_name: string | null
  is_active: boolean
  created_at: string
  events: Array<{ id: string; event_name: string; event_type: string; event_date: string | null; custom_url: string | null }>
}

export default function ClientsTable({ clients }: { clients: Client[] }) {
  const [list, setList] = useState(clients)
  const [loading, setLoading] = useState<string | null>(null)

  async function toggleActive(id: string, current: boolean) {
    setLoading(id)
    await fetch(`/api/admin/clients/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ is_active: !current }),
    })
    setList(l => l.map(c => c.id === id ? { ...c, is_active: !current } : c))
    setLoading(null)
  }

  async function deleteClient(id: string, name: string | null, email: string) {
    const label = name?.trim() ? `${name} (${email})` : email
    const ok = confirm(`¿Eliminar cliente ${label}?\nEsta acción no se puede deshacer.`)
    if (!ok) return

    setLoading(id)
    const res = await fetch(`/api/admin/clients/${id}`, { method: 'DELETE' })
    if (!res.ok) {
      const body = await res.json().catch(() => null)
      alert(body?.error ?? 'No se pudo eliminar el cliente.')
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
            <th>Tipo</th>
            <th>URL</th>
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
                  {event?.event_type === 'invitation' && <span className={styles.tag}>Invitación</span>}
                  {event?.event_type === 'gift_list' && <span className={styles.tagGift}>Lista</span>}
                  {event?.event_type === 'both' && <span className={styles.tagBoth}>Ambas</span>}
                  {!event && '—'}
                </td>
                <td>
                  {event?.custom_url
                    ? <a href={event.custom_url} target="_blank" rel="noreferrer" className={styles.urlLink}>Ver ↗</a>
                    : '—'}
                </td>
                <td>
                  <span className={client.is_active ? styles.badgeActive : styles.badgeInactive}>
                    {client.is_active ? 'Activo' : 'Inactivo'}
                  </span>
                </td>
                <td className={styles.tdActions}>
                  <button
                    className={styles.actionBtn}
                    onClick={() => toggleActive(client.id, client.is_active)}
                    disabled={loading === client.id}
                  >
                    {client.is_active ? 'Desactivar' : 'Activar'}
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
