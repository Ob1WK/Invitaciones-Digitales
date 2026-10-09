import { listClients } from '@/lib/data'
import Link from 'next/link'
import ClientsTable from './ClientsTable'
import styles from '../admin.module.css'

export default async function ClientesPage() {
  const clients = await listClients()

  return (
    <div className={styles.page}>
      <div className={styles.pageHeader}>
        <h1 className={styles.pageTitle}>Clientes</h1>
        <Link href="/admin/clientes/nuevo" className={styles.btnPrimary}>+ Nuevo cliente</Link>
      </div>
      <ClientsTable clients={clients} />
    </div>
  )
}
