import { listClients } from '@/lib/data'
import Link from 'next/link'
import styles from './admin.module.css'

export default async function AdminPage() {
  const clients = await listClients()
  const total = clients.length
  const active = clients.filter(c => c.payment_status === 'approved').length

  return (
    <div className={styles.page}>
      <div className={styles.pageHeader}>
        <h1 className={styles.pageTitle}>Resumen</h1>
        <Link href="/admin/clientes/nuevo" className={styles.btnPrimary}>+ Nuevo cliente</Link>
      </div>

      <div className={styles.statsGrid}>
        <div className={styles.statCard}>
          <span className={styles.statNum}>{total}</span>
          <span className={styles.statLabel}>Clientes totales</span>
        </div>
        <div className={styles.statCard}>
          <span className={styles.statNum}>{active}</span>
          <span className={styles.statLabel}>Invitaciones habilitadas</span>
        </div>
        <div className={styles.statCard}>
          <span className={styles.statNum}>{total - active}</span>
          <span className={styles.statLabel}>Pendientes / suspendidas</span>
        </div>
      </div>

      <div className={styles.section}>
        <h2 className={styles.sectionTitle}>Clientes recientes</h2>
        {clients.length > 0 ? (
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Nombre</th>
                <th>Email</th>
                <th>Estado</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {clients.slice(0, 5).map(client => (
                <tr key={client.id}>
                  <td>{client.full_name || '—'}</td>
                  <td>{client.email}</td>
                  <td>
                    <span className={client.payment_status === 'approved' ? styles.badgeActive : styles.badgeInactive}>
                      {client.payment_status === 'approved' ? 'Habilitada' : 'Pendiente'}
                    </span>
                  </td>
                  <td>
                    <Link href={`/admin/clientes`} className={styles.linkBtn}>Ver →</Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <div className={styles.empty}>
            <p>No hay clientes aún.</p>
            <Link href="/admin/clientes/nuevo" className={styles.btnPrimary}>Crear el primero</Link>
          </div>
        )}
      </div>
    </div>
  )
}
