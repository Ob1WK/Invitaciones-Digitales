'use client'
import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { PLANS, money } from '@/lib/catalog'
import { sendJson } from '@/lib/request'
import { confirmAction, toast } from '@/lib/toast'
import Icon from '@/components/ui/Icon'
import s from '@/components/panel/panel.module.css'

type Bank = { holder: string; bank: string; alias: string; cbu: string } | null
type Upgrade = { plan_id: string; price: string; reported_at: string | null; reference: string | null } | null

const RANK: Record<string, number> = { whatsapp: 1, panel: 2, full: 3 }

function CopyButton({ value, label }: { value: string; label: string }) {
  async function copy() {
    try { await navigator.clipboard.writeText(value); toast(`${label} copiado.`, 'success') }
    catch { toast('No se pudo copiar. Seleccioná el texto para copiarlo.', 'error') }
  }
  return <button type="button" className={s.iconBtn} onClick={copy} aria-label={`Copiar ${label}`} title={`Copiar ${label}`}><Icon name="copy" size={16} /></button>
}

// Plan de una cuenta habilitada: muestra el plan actual y permite mejorarlo pagando solo la diferencia.
export default function PlanCard({ planId, paid, prices, upgrade, bank }: {
  planId: string; paid: string | null; prices: Record<string, number | null>; upgrade: Upgrade; bank: Bank
}) {
  const router = useRouter()
  const [busy, setBusy] = useState<string | null>(null)
  const [reference, setReference] = useState('')
  const [, refresh] = useTransition()
  const current = PLANS.find(plan => plan.id === planId)
  const paidAmount = Number(paid ?? prices[planId] ?? 0)
  const options = PLANS.filter(plan => (RANK[plan.id] ?? 0) > (RANK[planId] ?? 0) && (prices[plan.id] ?? 0) > paidAmount)
  const target = upgrade ? PLANS.find(plan => plan.id === upgrade.plan_id) : null

  async function call(key: string, method: string, body: unknown, success: string) {
    setBusy(key)
    try {
      await sendJson('/api/dashboard/plan', method, body)
      toast(success, 'success')
      refresh(() => router.refresh())
    } catch (error) { toast(error instanceof Error ? error.message : 'No pudimos completar la acción.', 'error') }
    finally { setBusy(null) }
  }

  async function choose(plan: string, name: string, difference: number) {
    const ok = await confirmAction({ title: `¿Mejorar al plan ${name}?`, message: `Abonás solo la diferencia: ${money(difference)}. Tu plan actual sigue activo hasta que verifiquemos la transferencia.`, confirmLabel: 'Ver cómo pagar' })
    if (ok) await call(plan, 'POST', { plan }, 'Listo. Te mostramos los datos para transferir la diferencia.')
  }

  if (!current || (!upgrade && options.length === 0)) return null

  return <section className={s.card} aria-labelledby="plan-title">
    <div className={s.cardHeader}>
      <div><h2 id="plan-title" className={s.cardTitle}>Tu plan: {current.name}</h2>
        <p className={s.cardDesc}>{current.detail}{paid ? ` · Pagaste ${money(paid)}` : ''}</p></div>
      <Icon name="card" size={22} className={s.navTrail} />
    </div>

    {upgrade && target ? <>
      <p className={s.formNotice}><Icon name="info" />Pedido de mejora al plan <strong>{target.name}</strong>: transferí <strong>{money(upgrade.price)}</strong> (la diferencia). Tu plan actual sigue activo mientras tanto.</p>
      <dl className={s.bankList} style={{ marginTop: 14 }}>
        <div className={s.bankRow}><dt>Importe</dt><dd>{money(upgrade.price)}</dd><CopyButton value={String(Number(upgrade.price))} label="importe" /></div>
        {bank?.holder && <div className={s.bankRow}><dt>Titular</dt><dd>{bank.holder}</dd><CopyButton value={bank.holder} label="titular" /></div>}
        {bank?.bank && <div className={s.bankRow}><dt>Banco</dt><dd>{bank.bank}</dd><span /></div>}
        {bank?.alias && <div className={s.bankRow}><dt>Alias</dt><dd>{bank.alias}</dd><CopyButton value={bank.alias} label="alias" /></div>}
        {bank?.cbu && <div className={s.bankRow}><dt>CBU / CVU</dt><dd>{bank.cbu}</dd><CopyButton value={bank.cbu} label="CBU" /></div>}
      </dl>
      {upgrade.reported_at
        ? <p className={s.formNotice} style={{ marginTop: 14 }}><Icon name="clock" />Avisaste tu transferencia{upgrade.reference ? `: “${upgrade.reference}”` : ''}. La verificamos y te avisamos por email.</p>
        : <form className={s.form} style={{ marginTop: 14 }} onSubmit={e => { e.preventDefault(); void call('report', 'PATCH', { reference }, 'Recibimos tu aviso de pago.') }}>
            <div className={s.field}>
              <label className={s.label} htmlFor="upgrade-reference">¿Ya transferiste?</label>
              <input id="upgrade-reference" className={s.input} required minLength={4} maxLength={200} value={reference} onChange={e => setReference(e.target.value)} placeholder="Titular de la cuenta y número de operación" />
            </div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <button className={s.btnPrimary} disabled={busy !== null}>{busy === 'report' ? <><span className={s.spinner} />Enviando…</> : 'Avisar mi pago'}</button>
              <button type="button" className={s.btnGhost} disabled={busy !== null} onClick={() => void call('cancel', 'DELETE', undefined, 'Cancelaste la mejora de plan.')}>Cancelar mejora</button>
            </div>
          </form>}
    </> : <>
      <p className={s.cardDesc} style={{ marginBottom: 12 }}>¿Necesitás más funciones? Podés mejorar tu plan en cualquier momento y pagás solo la diferencia.</p>
      <div className={s.chips} style={{ gap: 10 }}>
        {options.map(plan => {
          const difference = (prices[plan.id] ?? 0) - paidAmount
          return <button key={plan.id} type="button" className={s.btnSoft} disabled={busy !== null} onClick={() => void choose(plan.id, plan.name, difference)}>
            {busy === plan.id ? <span className={s.spinner} /> : <Icon name="arrowRight" size={15} />}Plan {plan.name} · +{money(difference)}
          </button>
        })}
      </div>
      <p className={s.hint} style={{ marginTop: 10 }}>No se puede pasar a un plan inferior. Para otros cambios, escribinos.</p>
    </>}
  </section>
}
