import type { Metadata } from 'next'
import Link from 'next/link'
import { listClients } from '@/lib/data'
import Icon from '@/components/ui/Icon'
import s from '@/components/panel/panel.module.css'
import ClientsTable from './ClientsTable'

export const metadata: Metadata = { title: 'Clientes' }

export default async function ClientesPage() {
  const clients = await listClients()
  return (
    <div className={`${s.page} ${s.pageWide}`}>
      <header className={s.pageHeader}>
        <div>
          <p className={s.eyebrow}>Gestión</p>
          <h1 className={s.pageTitle}>Clientes</h1>
          <p className={s.pageSubtitle}>Confirmá transferencias, habilitá invitaciones y revisá el estado de cada cuenta.</p>
        </div>
        <div className={s.headerActions}><Link href="/admin/clientes/nuevo" className={s.btnPrimary}><Icon name="plus" size={16} />Nuevo cliente</Link></div>
      </header>
      <ClientsTable clients={[...clients]} />
    </div>
  )
}
