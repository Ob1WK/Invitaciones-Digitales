'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { OPENINGS, PLANS, THEMES, money } from '@/lib/catalog'
import type { ClientRecord } from '@/lib/data'
import type { getCatalog } from '@/lib/checkout'
import s from './dashboard.module.css'
export default function Checkout({ account, catalog }: { account: ClientRecord; catalog: Awaited<ReturnType<typeof getCatalog>> }) {
  const router = useRouter()
  const [plan, setPlan] = useState('full')
  const [theme, setTheme] = useState('boho')
  const [opening, setOpening] = useState('envelope')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [reference, setReference] = useState(account.payment_reference ?? '')
  async function send(method: string, body: object) {
    setBusy(true); setError('')
    try {
      const res = await fetch('/api/checkout', { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error)
      router.refresh()
    } catch (err) { setError(err instanceof Error ? err.message : 'No pudimos conectar. Intentá nuevamente.') }
    finally { setBusy(false) }
  }
  const selected = PLANS.find(p => p.id === account.plan_id)
  return <div className={s.page}>
    <p className={s.pageSubtitle}>Tu cuenta · {account.full_name}</p>
    <h1 className={s.pageTitle}>{account.payment_status === 'draft' ? 'Elegí cómo querés celebrar' : account.payment_status === 'suspended' ? 'Invitación suspendida' : 'Tu invitación está en espera'}</h1>
    {account.payment_status === 'draft' ? <>
      <p className={s.pageSubtitle}>1. Elegí tu plan · 2. Elegí el diseño y la apertura · 3. Transferí y esperá la aprobación</p>
      <form onSubmit={e => { e.preventDefault(); void send('POST', { plan, theme, opening }) }}>
        <div className={s.choiceGrid}>{PLANS.map(p => {
          const price = catalog.plans.find(item => item.id === p.id)?.price
          return <label key={p.id} className={s.choiceCard} data-selected={plan === p.id}>
            <input type="radio" name="plan" value={p.id} checked={plan === p.id} onChange={() => setPlan(p.id)} />
            <strong>{p.name}</strong><p>{p.detail}</p><b>{price ? money(price) : 'Precio por confirmar'}</b><small>Pago único por transferencia</small>
          </label>
        })}</div>
        <h2 className={s.sectionTitle}>Elegí el estilo de tu invitación</h2>
        <div className={s.choiceGrid}>{THEMES.map(t => <label className={s.choiceCard} data-selected={theme === t.id} key={t.id}>
          <input type="radio" name="theme" checked={theme === t.id} onChange={() => setTheme(t.id)} />
          <div className={s.themeSwatch} style={{ background: t.background, color: t.ink }}><span style={{ color: t.color }}>{t.symbol}</span><p>Sofía & Juan</p></div>
          <strong>{t.name}</strong><small>{t.detail}</small><a href={'/temas/' + t.id + '?apertura=' + opening} target="_blank" rel="noreferrer">Ver con esta apertura ↗</a>
        </label>)}</div>
        <h2 className={s.sectionTitle}>Elegí cómo empieza la experiencia</h2>
        <div className={s.choiceGrid}>{OPENINGS.map(item => <label className={s.choiceCard} data-selected={opening === item.id} key={item.id}>
          <input type="radio" name="opening" checked={opening === item.id} onChange={() => setOpening(item.id)} />
          <div className={s.openingSwatch} data-opening={item.id}><span>{item.symbol}</span></div>
          <strong>{item.name}</strong><small>{item.detail}</small>
        </label>)}</div>
        {error && <p className={s.formError} role="alert">{error}</p>}
        {(!catalog.plans.find(p => p.id === plan)?.price || !catalog.bank.holder || !(catalog.bank.alias || catalog.bank.cbu)) && <p className={s.pageSubtitle}>Estamos preparando los precios y datos de transferencia. Tu cuenta ya está creada; volvé más tarde para realizar tu pedido.</p>}
        <button className={s.btnPrimary} disabled={busy || !catalog.plans.find(p => p.id === plan)?.price || !catalog.bank.holder || !(catalog.bank.alias || catalog.bank.cbu)}>{busy ? 'Guardando…' : 'Elegir y ver datos de transferencia'}</button>
        <p className={s.pageSubtitle}>El editor se habilita cuando confirmemos tu pago. Podrás cambiar colores y contenido desde tu panel.</p>
      </form>
    </> : <section className={s.formCard}>
      <h2 className={s.sectionTitle}>{selected?.name} · {account.quoted_price ? money(account.quoted_price) : ''}</h2>
      {account.payment_status === 'suspended' ? <p>La publicación y el editor están pausados por administración. Tus datos siguen guardados.</p> : <>
        <p>Transferí el importe indicado. El acceso se habilita después de que revisemos tu pago.</p>
        <dl className={s.bankDetails}><dt>Titular</dt><dd>{catalog.bank.holder}</dd><dt>Banco</dt><dd>{catalog.bank.bank || '—'}</dd>
          <dt>Alias</dt><dd>{catalog.bank.alias || '—'}</dd><dt>CBU / CVU</dt><dd>{catalog.bank.cbu || '—'}</dd></dl>
        {account.payment_reported_at ? <p role="status">✓ Avisaste tu transferencia. Estamos revisando el pago.</p> : <form onSubmit={e => { e.preventDefault(); void send('PATCH', { reference }) }}>
          <label className={s.formLabel}>Titular y referencia de la transferencia<input className={s.formInput} required minLength={4} maxLength={200} value={reference} onChange={e => setReference(e.target.value)} /></label>
          <button className={s.btnPrimary} disabled={busy}>{busy ? 'Enviando…' : 'Ya transferí: avisar mi pago'}</button>
        </form>}
      </>}
      {error && <p role="alert" className={s.formError}>{error}</p>}
      <button className={s.btnGhost} onClick={() => router.refresh()}>Actualizar estado</button>
    </section>}
  </div>
}
