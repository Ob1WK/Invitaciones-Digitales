'use client'
import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { money } from '@/lib/catalog'
import { normalizeCode } from '@/lib/coupons'
import { sendJson } from '@/lib/request'
import { toast } from '@/lib/toast'
import Icon from '@/components/ui/Icon'
import s from '@/components/panel/panel.module.css'

export type FoundCoupon = { code: string; kind: 'percent' | 'fixed'; value: number }

// Campo de cupón. Sin pedido todavía (persisted = false) solo verifica el código y lo devuelve a la pantalla, que lo envía junto con el pedido.
// Con el pedido hecho (persisted = true) lo aplica o lo quita en el servidor y recarga el importe.
export default function CouponBox({ plan, applied, discount, persisted, onApplied, onRemoved }: {
  plan?: string
  applied: { code: string; label?: string } | null
  discount: number
  persisted: boolean
  onApplied?: (coupon: FoundCoupon) => void
  onRemoved?: () => void
}) {
  const router = useRouter()
  const [code, setCode] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [, refresh] = useTransition()

  async function apply() {
    setBusy(true); setError('')
    try {
      const res = await sendJson<FoundCoupon & { final: number }>('/api/checkout/coupon', 'POST', { code, plan })
      setCode('')
      if (persisted) {
        toast(res.final <= 0 ? '¡Tu cupón cubrió todo! Tu invitación ya está habilitada.' : 'Cupón aplicado. Revisá el nuevo importe a transferir.', 'success')
        refresh(() => router.refresh())
      }
      else onApplied?.({ code: res.code, kind: res.kind, value: res.value })
    } catch (err) { setError(err instanceof Error ? err.message : 'No pudimos aplicar el cupón.') }
    finally { setBusy(false) }
  }

  async function remove() {
    if (!persisted) { onRemoved?.(); return }
    setBusy(true); setError('')
    try {
      await sendJson('/api/checkout/coupon', 'DELETE')
      refresh(() => router.refresh())
    } catch (err) { setError(err instanceof Error ? err.message : 'No pudimos quitar el cupón.') }
    finally { setBusy(false) }
  }

  if (applied) return <div className={s.field}>
    <p className={s.formNotice} style={{ alignItems: 'center' }}>
      <Icon name="check" size={16} />
      <span style={{ flex: 1 }}><strong>{applied.code}</strong> · {applied.label ? `${applied.label} de descuento` : 'cupón aplicado'}{discount > 0 ? ` (−${money(discount)})` : ''}</span>
      <button type="button" className={`${s.btnGhost} ${s.sm}`} onClick={() => void remove()} disabled={busy}>Quitar</button>
    </p>
    {error && <p className={s.formError} role="alert"><Icon name="alert" size={16} />{error}</p>}
  </div>

  // No es un <form>: en el pedido ya está dentro del formulario del plan.
  return <div className={s.field}>
    <label className={s.label} htmlFor="coupon-code">¿Tenés un cupón de descuento?</label>
    <div style={{ display: 'flex', gap: 8 }}>
      <input id="coupon-code" className={s.input} value={code} onChange={e => setCode(normalizeCode(e.target.value))} placeholder="Código" maxLength={32} autoComplete="off" autoCapitalize="characters" style={{ flex: 1, textTransform: 'uppercase' }}
        onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); if (code.length >= 3 && !busy) void apply() } }} />
      <button type="button" className={s.btnSoft} onClick={() => void apply()} disabled={busy || code.length < 3}>{busy ? <span className={s.spinner} /> : 'Aplicar'}</button>
    </div>
    {error && <p className={s.formError} role="alert"><Icon name="alert" size={16} />{error}</p>}
  </div>
}
