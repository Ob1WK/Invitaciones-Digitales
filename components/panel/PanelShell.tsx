'use client'
import { useEffect, useState } from 'react'
import Link, { useLinkStatus } from 'next/link'
import { usePathname } from 'next/navigation'
import Icon, { type IconName } from '@/components/ui/Icon'
import s from './panel.module.css'

export type NavItem = { href: string; label: string; icon: IconName; external?: boolean; exact?: boolean; badge?: string | number }

function PendingDot() {
  const { pending } = useLinkStatus()
  return <span className={s.navPending} data-pending={pending || undefined} aria-hidden="true" />
}

function isActive(pathname: string, item: NavItem) {
  return item.exact ? pathname === item.href : pathname === item.href || pathname.startsWith(item.href + '/')
}

export default function PanelShell({ area, context, items, secondary = [], email, children }: {
  area: string
  context?: string | null
  items: NavItem[]
  secondary?: NavItem[]
  email: string
  children: React.ReactNode
}) {
  const pathname = usePathname()
  const [open, setOpen] = useState(false)
  const [lastPath, setLastPath] = useState(pathname)

  // Cierra el menú móvil al cambiar de página.
  if (lastPath !== pathname) { setLastPath(pathname); setOpen(false) }

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false) }
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = '' }
  }, [open])

  const link = (item: NavItem) => item.external
    ? <a key={item.href} href={item.href} target="_blank" rel="noreferrer" className={s.navLink}>
        <Icon name={item.icon} /><span className={s.navLabel}>{item.label}</span><Icon name="external" size={14} className={s.navTrail} />
      </a>
    : <Link key={item.href} href={item.href} className={s.navLink} aria-current={isActive(pathname, item) ? 'page' : undefined}>
        <Icon name={item.icon} /><span className={s.navLabel}>{item.label}</span>
        {item.badge ? <b className={s.navBadge}>{item.badge}</b> : <PendingDot />}
      </Link>

  return (
    <div className={s.layout}>
      <a href="#contenido" className="skip-link">Saltar al contenido</a>
      <header className={s.topbar}>
        <Link href={items[0]?.href ?? '/'} className={s.brand}><span className={s.brandMark} aria-hidden="true">✦</span><span><strong>INVITACIONES</strong><small>DIGITALES</small></span></Link>
        <button type="button" className={s.menuButton} onClick={() => setOpen(true)} aria-label="Abrir menú" aria-expanded={open} aria-controls="panel-sidebar"><Icon name="menu" size={22} /></button>
      </header>
      <div className={s.scrim} data-open={open || undefined} onClick={() => setOpen(false)} aria-hidden="true" />
      <aside id="panel-sidebar" className={s.sidebar} data-open={open || undefined} aria-label="Navegación del panel">
        <div className={s.sidebarHead}>
          <Link href={items[0]?.href ?? '/'} className={s.brand}><span className={s.brandMark} aria-hidden="true">✦</span><span><strong>INVITACIONES</strong><small>DIGITALES</small></span></Link>
          <button type="button" className={s.closeButton} onClick={() => setOpen(false)} aria-label="Cerrar menú"><Icon name="close" size={20} /></button>
        </div>
        <div className={s.context}>
          <small>{area}</small>
          {context && <strong title={context}>{context}</strong>}
        </div>
        <nav className={s.nav}>{items.map(link)}</nav>
        {secondary.length > 0 && <nav className={`${s.nav} ${s.navSecondary}`} aria-label="Accesos rápidos">{secondary.map(link)}</nav>}
        <div className={s.account}>
          <span className={s.avatar} aria-hidden="true">{email.slice(0, 1).toUpperCase()}</span>
          <span className={s.accountEmail} title={email}>{email}</span>
          <form action="/api/auth/signout" method="POST">
            <button type="submit" className={s.logout} aria-label="Cerrar sesión" title="Cerrar sesión"><Icon name="logout" size={17} /></button>
          </form>
        </div>
      </aside>
      <main id="contenido" className={s.main} tabIndex={-1}>{children}</main>
    </div>
  )
}
