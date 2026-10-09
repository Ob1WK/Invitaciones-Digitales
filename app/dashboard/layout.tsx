import { getSession } from '@/lib/auth/session'
import { getEventForClient } from '@/lib/data'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import styles from './dashboard.module.css'

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const user = await getSession()
  if (!user || user.role !== 'client') redirect('/login')
  const event = await getEventForClient(user.userId)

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
        {event && <p className={styles.eventName}>{event.event_name}</p>}
        <nav className={styles.sidebarNav}>
          <Link href="/dashboard" className={styles.navLink}>🏠 Mi panel</Link>
          <Link href="/" className={styles.navLink}>← Volver al inicio</Link>
          {user.payment_status === 'approved' && <Link href="/dashboard/editar" className={styles.navLink}>✎ Editar invitación</Link>}
          {user.payment_status === 'approved' && ['panel','full'].includes(user.plan_id ?? '') && (
            <Link href="/dashboard/invitados" className={styles.navLink}>👥 Invitados</Link>
          )}
          {user.payment_status === 'approved' && user.plan_id === 'full' && (
            <Link href="/dashboard/regalos" className={styles.navLink}>🎁 Lista de regalos</Link>
          )}
          {user.payment_status === 'approved' && event?.slug && (
            <a href={`/inv/${event.slug}`} target="_blank" rel="noreferrer" className={styles.navLinkExternal}>
              Ver mi invitación ↗
            </a>
          )}
        </nav>
        <div className={styles.sidebarFooter}>
          <p className={styles.userEmail}>{user.email}</p>
          <form action="/api/auth/signout" method="POST"><button type="submit" className={styles.logoutBtn}>Cerrar sesión</button></form>
        </div>
      </aside>
      <main className={styles.main}>{children}</main>
    </div>
  )
}
