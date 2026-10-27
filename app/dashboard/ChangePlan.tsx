'use client'
import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { PLANS, money } from '@/lib/catalog'
import { sendJson } from '@/lib/request'
import { toast } from '@/lib/toast'
import s from '@/components/panel/panel.module.css'

// Mientras el pago no se avisó, el cliente puede elegir otro plan: el importe se recalcula al precio vigente.
export default function ChangePlan({ current, prices }: { current: string; prices: Record<string, number | null> }) {
  const router = useRouter()
  const [plan, setPlan] = useState(current)
  const [busy, setBusy] = useState(false)
  const [, refresh] = useTransition()

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (plan === current) return
    setBusy(true)
    try {
      const data = await sendJson<{ free?: boolean }>('/api/dashboard/plan', 'POST', { plan })
      toast(data.free ? 'Plan actualizado. Tu cupón cubre todo: la invitación ya está habilitada.' : 'Plan actualizado. Revisá el importe a transferir.', 'success')
      refresh(() => router.refresh())
    } catch (error) { toast(error instanceof Error ? error.message : 'No pudimos cambiar el plan.', 'error') }
    finally { setBusy(false) }
  }

  return <details className={s.field} style={{ marginTop: 4 }}>
    <summary style={{ cursor: 'pointer', fontSize: '.88rem' }}>¿Elegiste otro plan? Cambialo acá</summary>
    <form className={s.form} onSubmit={submit} style={{ marginTop: 10 }}>
      <select className={s.select} value={plan} onChange={e => setPlan(e.target.value)} aria-label="Plan">
        {PLANS.map(item => <option key={item.id} value={item.id} disabled={!prices[item.id]}>{item.name} — {prices[item.id] ? money(prices[item.id]!) : 'a confirmar'}</option>)}
      </select>
      <button className={`${s.btnSoft} ${s.block}`} disabled={busy || plan === current}>{busy ? <span className={s.spinner} /> : 'Cambiar de plan'}</button>
    </form>
  </details>
}
