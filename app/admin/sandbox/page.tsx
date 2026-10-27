import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { getSession } from '@/lib/auth/session'
import { getClient } from '@/lib/data'
import { ensureSandbox } from '@/lib/sandbox'
import { PLANS, money, paymentState } from '@/lib/catalog'
import s from '@/components/panel/panel.module.css'
import SandboxPanel from './SandboxPanel'

export const metadata: Metadata = { title: 'Sandbox' }

export default async function Page() {
  const session = await getSession()
  if (!session || session.role !== 'admin') redirect('/login')
  const sandbox = await ensureSandbox(session.userId)
  const client = await getClient(sandbox.id)
  if (!client) redirect('/admin')
  const state = paymentState(client)
  const plan = PLANS.find(item => item.id === client.plan_id)
  const event = client.events?.[0]

  return <div className={s.page} style={{ width: 'min(860px, 100%)' }}>
    <header className={s.pageHeader}>
      <div>
        <p className={s.eyebrow}>Pruebas</p>
        <h1 className={s.pageTitle}>Sandbox</h1>
        <p className={s.pageSubtitle}>Una cuenta de cliente de prueba para recorrer todo como lo ve tu cliente: elegir plan, usar cupones, avisar el pago, editar, cargar invitados y regalos.</p>
      </div>
    </header>
    <SandboxPanel
      id={client.id}
      status={{ label: state.label, tone: state.tone }}
      plan={plan?.name ?? null}
      price={client.quoted_price ? money(client.quoted_price) : null}
      coupon={client.coupon_code}
      slug={client.payment_status === 'approved' ? event?.slug ?? null : null}
      hasData={!!event || client.payment_status !== 'draft'}
    />
  </div>
}
