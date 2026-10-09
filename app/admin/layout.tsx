import { getSession } from '@/lib/auth/session'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import styles from './admin.module.css'

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await getSession()

  if (!user || user.role !== 'admin') redirect('/login')

  return (
    <div className={styles.layout}>
      <aside className={styles.sidebar}>
        <div className={styles.sidebarLogoWrap}>
        <span className={styles.sidebarLogoSymbol}>✦</span>
        <div>
          <p className={styles.sidebarLogoTop}>INVITACIONES</p>
          <p className={styles.sidebarLogoBottom}>DIGITALES</p>
        </div>
      </div>
        <p className={styles.sidebarRole}>Panel Admin</p>
        <nav className={styles.sidebarNav}>
          <Link href="/admin" className={styles.navLink}>📊 Resumen</Link>
          <Link href="/admin/clientes" className={styles.navLink}>👥 Clientes</Link>
          <Link href="/admin/configuracion" className={styles.navLink}>Precios y transferencias</Link>
          <Link href="/" className={styles.navLink}>← Volver al inicio</Link>
          <Link href="/admin/clientes/nuevo" className={styles.navLinkCta}>+ Nuevo cliente</Link>
        </nav>
        <form action="/api/auth/signout" method="POST" className={styles.sidebarFooter}>
          <p className={styles.adminEmail}>{user.email}</p>
          <LogoutButton />
        </form>
      </aside>
      <main className={styles.main}>{children}</main>
    </div>
  )
}

function LogoutButton() {
  return (
    <button type="submit" className={styles.logoutBtn}>Cerrar sesión</button>
  )
}
