import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import styles from './dashboard.module.css'

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: event } = await supabase.from('events').select('*').eq('client_id', user.id).single()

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
          <Link href="/dashboard/plantilla" className={styles.navLink}>🎨 Mi plantilla</Link>
          {(!event || event.event_type === 'invitation' || event.event_type === 'both') && (
            <Link href="/dashboard/invitados" className={styles.navLink}>👥 Invitados</Link>
          )}
          {(!event || event.event_type === 'gift_list' || event.event_type === 'both') && (
            <Link href="/dashboard/regalos" className={styles.navLink}>🎁 Lista de regalos</Link>
          )}
          {event?.slug && (
            <a href={`/inv/${event.slug}/index.html`} target="_blank" rel="noreferrer" className={styles.navLinkExternal}>
              Ver mi invitación ↗
            </a>
          )}
        </nav>
        <div className={styles.sidebarFooter}>
          <p className={styles.userEmail}>{user.email}</p>
          <a href="/api/auth/signout" className={styles.logoutBtn}>Cerrar sesión</a>
        </div>
      </aside>
      <main className={styles.main}>{children}</main>
    </div>
  )
}
