'use client'
import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { PLANS, money } from '@/lib/catalog'
import { sendJson } from '@/lib/request'
import { confirmAction, toast } from '@/lib/toast'
import Icon from '@/components/ui/Icon'
import s from '@/components/panel/panel.module.css'

// Habilita la invitación sin esperar el pedido del cliente: queda registrado si pagó (y cuánto) o si es un regalo.
export default function ManualEnable({ clientId, label, planId, quotedPrice, prices }: {
  clientId: string
  label: string
  planId: string | null
  quotedPrice: string | null
  prices: Record<string, number | null>
}) {
  const router = useRouter()
  const [plan, setPlan] = useState(planId ?? 'full')
  const [origin, setOrigin] = useState<'transfer' | 'gift'>('transfer')
  // Importe a mano; vacío = el del pedido (si el plan no cambió) o el precio vigente del plan.
  const [amount, setAmount] = useState('')
  const [busy, setBusy] = useState(false)
  const [, refresh] = useTransition()

  const suggested = plan === planId && quotedPrice ? Number(quotedPrice) : prices[plan]
  const gift = origin === 'gift'

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    const planName = PLANS.find(item => item.id === plan)?.name ?? ''
    const ok = await confirmAction({
      title: `¿Habilitar a ${label}?`,
      message: gift ? `Plan ${planName} como regalo, sin cobro. Se habilita el editor y la invitación queda publicada.`
        : `Plan ${planName}, pagó ${suggested || amount ? money(amount || suggested || 0) : 'el importe del plan'}. Se habilita el editor y la invitación queda publicada.`,
      confirmLabel: gift ? 'Habilitar como regalo' : 'Confirmar pago y habilitar',
    })
    if (!ok) return
    setBusy(true)
    try {
      await sendJson(`/api/admin/clients/${clientId}`, 'PATCH', { payment_status: 'approved', plan_id: plan, origin, ...(!gift && amount ? { amount } : {}) })
      toast(gift ? 'Invitación habilitada como regalo.' : 'Pago registrado. La invitación ya está habilitada.', 'success')
      refresh(() => router.refresh())
    } catch (error) { toast(error instanceof Error ? error.message : 'No pudimos habilitar la invitación.', 'error') }
    finally { setBusy(false) }
  }

  return <section className={s.card} aria-labelledby="manual-title">
    <div className={s.cardHeader}><div><h2 id="manual-title" className={s.cardTitle}>Habilitar manualmente</h2>
      <p className={s.cardDesc}>Para cobros fuera de la plataforma (efectivo, otra cuenta) o para regalar la invitación. No hace falta que el cliente haya hecho el pedido.</p></div><Icon name="gift" size={20} className={s.navTrail} /></div>
    <form className={s.form} onSubmit={e => void submit(e)}>
      <div className={s.fieldRow}>
        <label className={s.field}><span className={s.label}>Plan</span>
          <select className={s.select} value={plan} onChange={e => setPlan(e.target.value)}>
            {PLANS.map(item => <option key={item.id} value={item.id}>{item.name}{prices[item.id] ? ` — ${money(prices[item.id]!)}` : ''}</option>)}
          </select>
        </label>
        <fieldset className={s.field} style={{ border: 0, padding: 0, margin: 0 }}>
          <legend className={s.label}>¿Cómo se abonó?</legend>
          <div className={s.chips} role="group" aria-label="Cómo se abonó">
            <button type="button" className={s.chip} aria-pressed={!gift} onClick={() => setOrigin('transfer')}>Pagó</button>
            <button type="button" className={s.chip} aria-pressed={gift} onClick={() => setOrigin('gift')}>Es un regalo mío</button>
          </div>
        </fieldset>
      </div>
      {!gift && <label className={s.field}><span className={s.label}>Importe cobrado <em>· opcional</em></span>
        <span className={s.inputGroup}>
          <span aria-hidden="true" style={{ position: 'absolute', left: 15, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-soft)' }}>$</span>
          <input className={s.input} style={{ paddingLeft: 32 }} type="number" inputMode="decimal" min="0" step="0.01" value={amount} onChange={e => setAmount(e.target.value)} placeholder={suggested ? String(suggested) : 'Importe'} />
        </span>
        <span className={s.hint}>Si lo dejás vacío se registra {suggested ? money(suggested) : 'el precio vigente del plan'}.</span>
      </label>}
      {gift && <p className={s.formNotice}><Icon name="info" />Un regalo queda sin importe: no suma a los ingresos. Si más adelante el cliente mejora de plan, paga solo la diferencia con el plan regalado.</p>}
      <div className={s.formActions}>
        <button className={s.btnPrimary} disabled={busy}>{busy ? <><span className={s.spinner} />Guardando…</> : <><Icon name="check" size={16} />{gift ? 'Habilitar como regalo' : 'Confirmar pago y habilitar'}</>}</button>
      </div>
    </form>
  </section>
}
