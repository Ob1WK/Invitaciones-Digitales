import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import styles from './admin.module.css'

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user || user.email !== process.env.ADMIN_EMAIL) redirect('/login')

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
          <Link href="/admin/clientes/nuevo" className={styles.navLinkCta}>+ Nuevo cliente</Link>
        </nav>
        <form action="/auth/signout" method="POST" className={styles.sidebarFooter}>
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
    <a href="/api/auth/signout" className={styles.logoutBtn}>Cerrar sesión</a>
  )
}
