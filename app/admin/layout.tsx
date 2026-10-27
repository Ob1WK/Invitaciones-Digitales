import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { getSession } from '@/lib/auth/session'
import { db } from '@/lib/db'
import PanelShell, { type NavItem } from '@/components/panel/PanelShell'

export const metadata: Metadata = { title: { default: 'Administración', template: '%s · Administración' }, robots: { index: false } }

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await getSession()
  if (!user || user.role !== 'admin') redirect('/login')
  const [{ reported }] = await db<{ reported: number }[]>`
    SELECT count(*)::int AS reported FROM accounts
    WHERE role = 'client' AND NOT is_sandbox AND payment_status = 'pending' AND payment_reported_at IS NOT NULL`

  const items: NavItem[] = [
    { href: '/admin', label: 'Resumen', icon: 'chart', exact: true },
    { href: '/admin/clientes', label: 'Clientes', icon: 'users', badge: reported || undefined },
    { href: '/admin/cupones', label: 'Cupones', icon: 'sparkle' },
    { href: '/admin/configuracion', label: 'Precios y cobros', icon: 'settings' },
    { href: '/admin/sandbox', label: 'Sandbox', icon: 'monitor' },
  ]
  const secondary: NavItem[] = [
    { href: '/admin/clientes/nuevo', label: 'Nuevo cliente', icon: 'plus' },
    { href: '/', label: 'Ir al sitio', icon: 'arrowLeft', exact: true },
  ]

  return <PanelShell area="Administración" items={items} secondary={secondary} email={user.email}>{children}</PanelShell>
}
