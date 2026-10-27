'use client'
import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { couponLabel, couponState } from '@/lib/coupons'
import { sendJson } from '@/lib/request'
import { confirmAction, toast } from '@/lib/toast'
import Icon from '@/components/ui/Icon'
import s from '@/components/panel/panel.module.css'
import type { CouponRow } from './page'

const EMPTY = { code: '', kind: 'percent', value: '', max_uses: '', expires_at: '', note: '' }

export default function Coupons({ coupons }: { coupons: CouponRow[] }) {
  const router = useRouter()
  const [form, setForm] = useState(EMPTY)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [, refresh] = useTransition()
  const set = (key: keyof typeof EMPTY) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setForm(f => ({ ...f, [key]: e.target.value }))

  async function create(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setError('')
    try {
      await sendJson('/api/admin/coupons', 'POST', form)
      toast(`Cupón ${form.code.trim().toUpperCase()} creado.`, 'success')
      setForm(EMPTY)
      refresh(() => router.refresh())
    } catch (err) { setError(err instanceof Error ? err.message : 'No pudimos crear el cupón.') }
    finally { setBusy(false) }
  }

  async function toggle(coupon: CouponRow) {
    try {
      await sendJson(`/api/admin/coupons/${coupon.id}`, 'PATCH', { is_active: !coupon.is_active })
      toast(coupon.is_active ? 'Cupón pausado.' : 'Cupón activado.', 'success')
      refresh(() => router.refresh())
    } catch (err) { toast(err instanceof Error ? err.message : 'No pudimos actualizar el cupón.', 'error') }
  }

  async function remove(coupon: CouponRow) {
    const ok = await confirmAction({ title: `¿Eliminar el cupón ${coupon.code}?`, message: 'Deja de poder usarse. Los pedidos que ya lo usaron conservan su descuento.', confirmLabel: 'Eliminar', tone: 'danger' })
    if (!ok) return
    try {
      await sendJson(`/api/admin/coupons/${coupon.id}`, 'DELETE')
      toast('Cupón eliminado.', 'success')
      refresh(() => router.refresh())
    } catch (err) { toast(err instanceof Error ? err.message : 'No pudimos eliminar el cupón.', 'error') }
  }

  const percent = form.kind === 'percent'

  return <div className={s.page}>
    <header className={s.pageHeader}>
      <div>
        <p className={s.eyebrow}>Ventas</p>
        <h1 className={s.pageTitle}>Cupones de descuento</h1>
        <p className={s.pageSubtitle}>Los clientes los ingresan al elegir su plan, antes de avisar el pago, y el importe a transferir se recalcula.</p>
      </div>
    </header>

    <form className={s.card} onSubmit={create} aria-labelledby="new-coupon">
      <div className={s.cardHeader}><div><h2 id="new-coupon" className={s.cardTitle}>Nuevo cupón</h2></div><Icon name="sparkle" size={20} className={s.navTrail} /></div>
      <div className={s.form}>
        <div className={s.fieldRow}>
          <label className={s.field}><span className={s.label}>Código</span>
            <input className={s.input} required minLength={3} maxLength={32} value={form.code} onChange={set('code')} placeholder="BIENVENIDA10" autoCapitalize="characters" autoComplete="off" style={{ textTransform: 'uppercase' }} />
          </label>
          <label className={s.field}><span className={s.label}>Tipo de descuento</span>
            <select className={s.select} value={form.kind} onChange={set('kind')}>
              <option value="percent">Porcentaje (%)</option>
              <option value="fixed">Monto fijo ($)</option>
            </select>
          </label>
        </div>
        <div className={s.fieldRow}>
          <label className={s.field}><span className={s.label}>{percent ? 'Porcentaje' : 'Monto a descontar'}</span>
            <input className={s.input} required type="number" inputMode="decimal" min="0.01" max={percent ? 100 : undefined} step={percent ? '0.01' : '1'} value={form.value} onChange={set('value')} placeholder={percent ? '10' : '5000'} />
            <span className={s.hint}>{percent ? 'Con 100 la invitación sale gratis: se habilita sola, sin transferencia.' : 'Si el monto alcanza o supera el precio del plan, la invitación sale gratis y se habilita sola.'}</span>
          </label>
          <label className={s.field}><span className={s.label}>Usos máximos <em>· vacío: ilimitado</em></span>
            <input className={s.input} type="number" inputMode="numeric" min="1" step="1" value={form.max_uses} onChange={set('max_uses')} placeholder="Ilimitado" />
          </label>
        </div>
        <div className={s.fieldRow}>
          <label className={s.field}><span className={s.label}>Vence el <em>· opcional</em></span>
            <input className={s.input} type="date" value={form.expires_at} onChange={set('expires_at')} />
          </label>
          <label className={s.field}><span className={s.label}>Nota interna <em>· opcional</em></span>
            <input className={s.input} maxLength={200} value={form.note} onChange={set('note')} placeholder="Para qué campaña o persona es" />
          </label>
        </div>
        {error && <p className={s.formError} role="alert"><Icon name="alert" size={16} />{error}</p>}
        <div className={s.formActions}>
          <button className={s.btnPrimary} disabled={busy}>{busy ? <><span className={s.spinner} />Creando…</> : <><Icon name="plus" size={16} />Crear cupón</>}</button>
        </div>
      </div>
    </form>

    <section className={s.card} aria-labelledby="coupon-list">
      <div className={s.cardHeader}><div><h2 id="coupon-list" className={s.cardTitle}>Tus cupones</h2></div></div>
      {coupons.length === 0 ? <div className={s.empty}>
        <span className={s.emptyIcon}><Icon name="sparkle" size={26} /></span>
        <h3>Todavía no creaste cupones</h3>
        <p>Creá el primero arriba y pasale el código a quien quieras.</p>
      </div> : <div className={s.tableWrap}>
        <table className={`${s.table} ${s.stack}`}>
          <thead><tr><th>Código</th><th>Descuento</th><th className={s.num}>Usos</th><th>Vence</th><th>Estado</th><th><span className="sr-only">Acciones</span></th></tr></thead>
          <tbody>{coupons.map(coupon => {
            const state = couponState(coupon)
            return <tr key={coupon.id}>
              <td className={s.primaryCell}><strong>{coupon.code}</strong>{coupon.note && <span className={s.cellSub}>{coupon.note}</span>}</td>
              <td>{couponLabel(coupon)}</td>
              <td className={s.num}>{coupon.used_count}{coupon.max_uses !== null ? ` / ${coupon.max_uses}` : ''}</td>
              <td data-optional>{coupon.expires_at ? new Date(coupon.expires_at).toLocaleDateString('es-AR', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'America/Argentina/Buenos_Aires' }) : 'Sin vencimiento'}</td>
              <td><span className={s.badge} data-tone={state.tone}>{state.label}</span></td>
              <td><div className={s.cellActions}>
                <button type="button" className={`${s.btnGhost} ${s.sm}`} onClick={() => void toggle(coupon)}>{coupon.is_active ? 'Pausar' : 'Activar'}</button>
                <button type="button" className={s.iconBtn} data-tone="danger" onClick={() => void remove(coupon)} aria-label={`Eliminar el cupón ${coupon.code}`} title="Eliminar"><Icon name="trash" size={15} /></button>
              </div></td>
            </tr>
          })}</tbody>
        </table>
      </div>}
    </section>
  </div>
}
