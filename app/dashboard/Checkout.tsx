'use client'
import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { OPENINGS, PLANS, THEMES, money } from '@/lib/catalog'
import type { ClientRecord } from '@/lib/data'
import type { getCatalog } from '@/lib/checkout'
import { sendJson } from '@/lib/request'
import { toast } from '@/lib/toast'
import { track } from '@/lib/analytics'
import Icon from '@/components/ui/Icon'
import ChangePlan from './ChangePlan'
import CouponBox, { type FoundCoupon } from './CouponBox'
import { couponLabel, discountFor } from '@/lib/coupons'
import s from '@/components/panel/panel.module.css'

type Catalog = Awaited<ReturnType<typeof getCatalog>>

function CopyButton({ value, label }: { value: string; label: string }) {
  async function copy() {
    try { await navigator.clipboard.writeText(value); toast(`${label} copiado.`, 'success') }
    catch { toast('No se pudo copiar. Seleccioná el texto para copiarlo.', 'error') }
  }
  return <button type="button" className={s.iconBtn} onClick={copy} aria-label={`Copiar ${label}`} title={`Copiar ${label}`}><Icon name="copy" size={16} /></button>
}

export default function Checkout({ account, catalog, design }: { account: ClientRecord; catalog: Catalog; design: { theme: string; opening: string; edited: boolean } }) {
  const router = useRouter()
  const [plan, setPlan] = useState('full')
  const { theme, opening } = design
  const [busy, setBusy] = useState(false)
  const [refreshing, startRefresh] = useTransition()
  const [error, setError] = useState('')
  const [reference, setReference] = useState(account.payment_reference ?? '')
  const [coupon, setCoupon] = useState<FoundCoupon | null>(null)

  async function send(method: string, body: object, success: string) {
    setBusy(true); setError('')
    try {
      const data = await sendJson<{ free?: boolean }>('/api/checkout', method, body)
      track(method === 'POST' ? 'Pedido' : 'Pago avisado')
      toast(data.free ? '¡Tu cupón cubrió todo! Tu invitación ya está habilitada.' : success, 'success')
      router.refresh()
    } catch (err) { setError(err instanceof Error ? err.message : 'No pudimos conectar. Intentá nuevamente.') }
    finally { setBusy(false) }
  }

  const priceOf = (id: string) => catalog.plans.find(item => item.id === id)?.price
  const bankReady = !!catalog.bank?.holder && !!(catalog.bank.alias || catalog.bank.cbu)
  // Con un cupón que cubre todo no hace falta que estén cargados los datos de transferencia.
  const coversAll = !!coupon && !!priceOf(plan) && discountFor(coupon, Number(priceOf(plan))) >= Number(priceOf(plan))
  const canOrder = !!priceOf(plan) && (bankReady || coversAll)
  const firstName = account.full_name?.trim().split(' ')[0]

  if (account.payment_status !== 'draft') {
    const selected = PLANS.find(p => p.id === account.plan_id)
    const suspended = account.payment_status === 'suspended'
    const reported = !!account.payment_reported_at
    return <div className={s.page}>
      <header className={s.pageHeader}>
        <div>
          <p className={s.eyebrow}>Tu pedido</p>
          <h1 className={s.pageTitle}>{suspended ? 'Invitación pausada' : reported ? 'Estamos revisando tu pago' : 'Último paso: la transferencia'}</h1>
          <p className={s.pageSubtitle}>{suspended ? 'La publicación y el editor están pausados por administración. Tus datos siguen guardados.' : reported ? 'Recibimos tu aviso. Cuando confirmemos la transferencia se habilita el editor y tu invitación queda publicada.' : 'Transferí el importe exacto y avisanos desde acá. Habilitamos tu invitación apenas verificamos el pago.'}</p>
        </div>
      </header>

      {!suspended && <Link href="/dashboard/editar" className={s.formNotice} style={{ textDecoration: 'none' }}>
        <Icon name="edit" />
        <span><strong>Mientras verificamos tu pago, dejá lista tu invitación.</strong> Podés completar los datos, subir fotos y ver cómo queda. Se publica apenas se habilite →</span>
      </Link>}

      {!suspended && <ol className={s.steps} aria-label="Progreso del pedido">
        <li className={s.step} data-state="done">Plan y diseño</li>
        <li className={s.step} data-state={reported ? 'done' : 'current'}>Transferencia</li>
        <li className={s.step} data-state={reported ? 'current' : undefined}>Verificación</li>
        <li className={s.step}>Editar y compartir</li>
      </ol>}

      <div className={s.checkoutLayout}>
        <section className={s.card}>
          <div className={s.statusHero} style={{ marginBottom: 22 }}>
            <span className={s.statusIcon} data-tone={suspended ? 'red' : reported ? 'green' : undefined}><Icon name={suspended ? 'lock' : reported ? 'clock' : 'card'} size={24} /></span>
            <div><h2 className={s.cardTitle}>{selected?.name ?? 'Plan'} · {account.quoted_price ? money(account.quoted_price) : '—'}</h2><p className={s.cardDesc}>{selected?.detail}</p></div>
          </div>
          {account.coupon_code && account.discount_amount && account.list_price && <dl className={s.summaryList} style={{ marginBottom: 18 }}>
            <div><dt>Precio del plan</dt><dd>{money(account.list_price)}</dd></div>
            <div><dt>Cupón {account.coupon_code}</dt><dd>−{money(account.discount_amount)}</dd></div>
          </dl>}
          {!suspended && <>
            <h3 className={s.label} style={{ marginBottom: 6 }}>Datos para transferir</h3>
            <dl className={s.bankList}>
              {account.quoted_price && <div className={s.bankRow}><dt>Importe</dt><dd>{money(account.quoted_price)}</dd><CopyButton value={String(Number(account.quoted_price))} label="importe" /></div>}
              <div className={s.bankRow}><dt>Titular</dt><dd>{catalog.bank?.holder || '—'}</dd>{catalog.bank?.holder ? <CopyButton value={catalog.bank.holder} label="titular" /> : <span />}</div>
              {catalog.bank?.bank && <div className={s.bankRow}><dt>Banco</dt><dd>{catalog.bank.bank}</dd><span /></div>}
              {catalog.bank?.alias && <div className={s.bankRow}><dt>Alias</dt><dd>{catalog.bank.alias}</dd><CopyButton value={catalog.bank.alias} label="alias" /></div>}
              {catalog.bank?.cbu && <div className={s.bankRow}><dt>CBU / CVU</dt><dd>{catalog.bank.cbu}</dd><CopyButton value={catalog.bank.cbu} label="CBU" /></div>}
            </dl>
          </>}
        </section>

        <aside className={`${s.card} ${s.summary}`}>
          {suspended ? <p className={s.cardDesc}>Si creés que es un error, respondé al último mensaje que recibiste de nosotros.</p>
          : reported ? <>
            <p className={s.formNotice}><Icon name="check" />Avisaste tu transferencia{account.payment_reference ? `: “${account.payment_reference}”` : ''}.</p>
            <p className={s.cardDesc}>La verificación es manual. Podés actualizar el estado cuando quieras.</p>
          </> : <form className={s.form} onSubmit={e => { e.preventDefault(); void send('PATCH', { reference }, 'Recibimos tu aviso de pago.') }}>
            <div className={s.field}>
              <label className={s.label} htmlFor="reference">¿Ya transferiste?</label>
              <input id="reference" className={s.input} required minLength={4} maxLength={200} value={reference} onChange={e => setReference(e.target.value)} placeholder="Titular de la cuenta y número de operación" />
              <p className={s.hint}>Nos ayuda a encontrar tu transferencia más rápido.</p>
            </div>
            <button className={`${s.btnPrimary} ${s.block}`} disabled={busy}>{busy ? <><span className={s.spinner} />Enviando…</> : 'Avisar mi pago'}</button>
          </form>}
          {!suspended && !reported && <CouponBox persisted applied={account.coupon_code ? { code: account.coupon_code } : null} discount={Number(account.discount_amount ?? 0)} />}
          {!suspended && !reported && account.plan_id && <ChangePlan current={account.plan_id} prices={Object.fromEntries(catalog.plans.map(item => [item.id, item.price === null ? null : Number(item.price)]))} />}
          {error && <p role="alert" className={s.formError}><Icon name="alert" size={16} />{error}</p>}
          <button type="button" className={`${s.btnGhost} ${s.block}`} onClick={() => startRefresh(() => router.refresh())} disabled={refreshing}>
            {refreshing ? <span className={s.spinner} /> : <Icon name="refresh" size={16} />}Actualizar estado
          </button>
        </aside>
      </div>
    </div>
  }

  const listPrice = priceOf(plan) ? Number(priceOf(plan)) : null
  const discount = coupon && listPrice ? discountFor(coupon, listPrice) : 0
  const total = listPrice === null ? null : listPrice - discount
  const free = coupon !== null && total !== null && total <= 0
  const planInfo = PLANS.find(p => p.id === plan)!
  const themeInfo = THEMES.find(t => t.id === theme)!
  const openingInfo = OPENINGS.find(o => o.id === opening)!

  return <div className={s.page}>
    <header className={s.pageHeader}>
      <div>
        <p className={s.eyebrow}>{firstName ? `Hola, ${firstName}` : 'Tu cuenta está lista'}</p>
        <h1 className={s.pageTitle}>Elegí tu plan</h1>
        <p className={s.pageSubtitle}>Armá tu invitación primero y pagá cuando estés conforme: el editor y la vista previa son gratis. La publicamos cuando verificamos tu transferencia.</p>
      </div>
    </header>

    <ol className={s.steps} aria-label="Pasos">
      <li className={s.step} data-state="current">Plan</li>
      <li className={s.step}>Transferencia</li>
      <li className={s.step}>Verificación</li>
      <li className={s.step}>Editar y compartir</li>
    </ol>

    <form className={s.checkoutLayout} onSubmit={e => { e.preventDefault(); void send('POST', { plan, ...(coupon ? { coupon: coupon.code } : {}) }, '¡Listo! Te mostramos los datos para transferir.') }}>
      <div className={s.form} style={{ gap: 32 }}>
        <fieldset className={s.field} style={{ border: 0, gap: 14 }}>
          <legend className={s.cardTitle} style={{ marginBottom: 14 }}>1 · Plan</legend>
          <div className={s.choiceGrid}>{PLANS.map(p => {
            const price = priceOf(p.id)
            return <label key={p.id} className={s.choiceCard}>
              <input type="radio" name="plan" value={p.id} checked={plan === p.id} onChange={() => setPlan(p.id)} />
              <span className={s.choiceCheck}><Icon name="check" size={13} /></span>
              {'featured' in p && p.featured ? <span className={s.choicePopular}>Más elegido</span> : <small>{p.eyebrow}</small>}
              <strong>{p.name}</strong>
              <span className={s.choicePrice}>{price ? money(price) : 'A confirmar'}</span>
              <ul className={s.choiceFeatures}>{p.features.map(f => <li key={f}><Icon name="check" size={14} />{f}</li>)}</ul>
            </label>
          })}</div>
        </fieldset>

        <section className={s.card} aria-labelledby="design-title">
          <div className={s.cardHeader}>
            <div><h2 id="design-title" className={s.cardTitle}>2 · Tu diseño</h2>
              <p className={s.cardDesc}>{design.edited ? 'Ya empezaste a armarla. El diseño y la apertura se cambian desde el editor, con vista previa en vivo.' : 'Elegís el diseño, los colores y la apertura animada en el editor, con vista previa en vivo. Podés hacerlo antes o después de pagar.'}</p></div>
          </div>
          <dl className={s.summaryList} style={{ marginBottom: 14 }}>
            <div><dt>Diseño</dt><dd>{THEMES.find(item => item.id === theme)?.name ?? '—'}</dd></div>
            <div><dt>Apertura</dt><dd>{OPENINGS.find(item => item.id === opening)?.name ?? '—'}</dd></div>
          </dl>
          <Link href="/dashboard/editar" className={s.btnPrimary}><Icon name="edit" size={16} />{design.edited ? 'Seguir con mi invitación' : 'Armar mi invitación'}</Link>
        </section>
      </div>

      <aside className={`${s.card} ${s.summary}`} aria-label="Resumen del pedido">
        <h2 className={s.cardTitle}>Tu elección</h2>
        <dl className={s.summaryList}>
          <div><dt>Plan</dt><dd>{planInfo.name}</dd></div>
          <div><dt>Diseño</dt><dd>{themeInfo.name}</dd></div>
          <div><dt>Apertura</dt><dd>{openingInfo.name}</dd></div>
        </dl>
        <a className={s.choiceLink} href={`/temas/${theme}?apertura=${opening}`} target="_blank" rel="noreferrer">Probar esta combinación<Icon name="external" size={13} /></a>
        <CouponBox plan={plan} persisted={false} applied={coupon ? { code: coupon.code, label: couponLabel(coupon) } : null} discount={discount} onApplied={setCoupon} onRemoved={() => setCoupon(null)} />
        {coupon && discount > 0 && listPrice && <dl className={s.summaryList}>
          <div><dt>Precio del plan</dt><dd>{money(listPrice)}</dd></div>
          <div><dt>Cupón {coupon.code}</dt><dd>−{money(discount)}</dd></div>
        </dl>}
        <div className={s.summaryTotal}><span>Pago único</span><strong>{total === null ? '—' : free ? 'Gratis' : money(total)}</strong></div>
        {!canOrder && <p className={s.formNotice}><Icon name="info" />Estamos preparando los precios y datos de transferencia. Tu cuenta ya está creada: volvé en un rato para hacer tu pedido.</p>}
        {error && <p className={s.formError} role="alert"><Icon name="alert" size={16} />{error}</p>}
        <button className={`${s.btnPrimary} ${s.block}`} disabled={busy || !canOrder}>{busy ? <><span className={s.spinner} />Guardando…</> : free ? <>Habilitar mi invitación gratis<Icon name="check" size={16} /></> : <>Continuar al pago<Icon name="arrowRight" size={16} /></>}</button>
        <p className={s.hint}>El editor se habilita cuando confirmemos tu transferencia.</p>
        <p className={s.formNotice}><Icon name="info" />La invitación queda publicada hasta 30 días después de la fecha de tu evento. Luego se elimina junto con la lista de invitados y los regalos: exportá lo que quieras conservar antes de esa fecha.</p>
      </aside>
    </form>
  </div>
}
