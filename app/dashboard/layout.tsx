import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { getSession } from '@/lib/auth/session'
import { getEventForClient } from '@/lib/data'
import { hasFeature } from '@/lib/catalog'
import PanelShell, { type NavItem } from '@/components/panel/PanelShell'

export const metadata: Metadata = { title: { default: 'Mi panel', template: '%s · Mi panel' }, robots: { index: false } }

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const user = await getSession()
  if (!user || user.role !== 'client') redirect('/login')
  const event = await getEventForClient(user.userId)
  const approved = user.payment_status === 'approved'

  const items: NavItem[] = [{ href: '/dashboard', label: approved ? 'Resumen' : 'Mi pedido', icon: 'home', exact: true }]
  if (user.payment_status !== 'suspended') items.push({ href: '/dashboard/editar', label: 'Editar invitación', icon: 'edit' })
  if (approved && hasFeature(user.plan_id, 'guests')) items.push({ href: '/dashboard/invitados', label: 'Invitados', icon: 'users' })
  if (approved && hasFeature(user.plan_id, 'gifts')) items.push({ href: '/dashboard/regalos', label: 'Lista de regalos', icon: 'gift' })

  const secondary: NavItem[] = []
  if (approved && event?.slug) secondary.push({ href: `/${event.slug}`, label: 'Ver mi invitación', icon: 'eye', external: true })
  secondary.push({ href: '/', label: 'Ir al sitio', icon: 'arrowLeft', external: false, exact: true })

  return (
    <PanelShell area="Mi celebración" context={approved ? event?.event_name : null} items={items} secondary={secondary} email={user.email}>
      {children}
    </PanelShell>
  )
}
