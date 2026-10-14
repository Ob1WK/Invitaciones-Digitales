'use client'
import { useState } from 'react'
import { PLANS } from '@/lib/catalog'
import type { getCatalog } from '@/lib/checkout'
import { sendJson } from '@/lib/request'
import { toast } from '@/lib/toast'
import Icon from '@/components/ui/Icon'
import s from '@/components/panel/panel.module.css'

export default function Settings({ catalog }: { catalog: Awaited<ReturnType<typeof getCatalog>> }) {
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [dirty, setDirty] = useState(false)

  async function save(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); setBusy(true); setError('')
    try {
      await sendJson('/api/admin/settings', 'POST', Object.fromEntries(new FormData(e.currentTarget)))
      setDirty(false)
      toast('Configuración guardada. Los pedidos existentes conservan su importe.', 'success')
    } catch (err) { setError(err instanceof Error ? err.message : 'No pudimos guardar los cambios.') }
    finally { setBusy(false) }
  }

  return <div className={s.page} style={{ width: 'min(860px, 100%)' }}>
    <header className={s.pageHeader}>
      <div>
        <p className={s.eyebrow}>Configuración</p>
        <h1 className={s.pageTitle}>Precios y cobros</h1>
        <p className={s.pageSubtitle}>Los clientes ven estos datos al elegir su plan. Hasta completarlos no se pueden hacer pedidos.</p>
      </div>
    </header>
    <form className={s.form} onSubmit={save} onChange={() => setDirty(true)}>
      <section className={s.card}>
        <div className={s.cardHeader}><div><h2 className={s.cardTitle}>Precios por plan</h2><p className={s.cardDesc}>En pesos argentinos. Pago único.</p></div><Icon name="card" size={20} className={s.navTrail} /></div>
        <div className={s.form}>
          {PLANS.map(p => <label className={s.field} key={p.id}>
            <span className={s.label}>{p.name} <em>· {p.detail}</em></span>
            <span className={s.inputGroup}>
              <span aria-hidden="true" style={{ position: 'absolute', left: 15, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-soft)' }}>$</span>
              <input name={p.id} className={s.input} style={{ paddingLeft: 32 }} required type="number" inputMode="decimal" min="0.01" step="0.01" defaultValue={catalog.plans.find(row => row.id === p.id)?.price ?? ''} />
            </span>
          </label>)}
        </div>
      </section>
      <section className={s.card}>
        <div className={s.cardHeader}><div><h2 className={s.cardTitle}>Datos para transferencias</h2><p className={s.cardDesc}>Completá el alias o un CBU/CVU de 22 dígitos.</p></div><Icon name="lock" size={20} className={s.navTrail} /></div>
        <div className={s.form}>
          <div className={s.fieldRow}>
            <label className={s.field}><span className={s.label}>Titular</span><input name="holder" className={s.input} defaultValue={catalog.bank?.holder} maxLength={160} required /></label>
            <label className={s.field}><span className={s.label}>Banco <em>· opcional</em></span><input name="bank" className={s.input} defaultValue={catalog.bank?.bank} maxLength={160} /></label>
          </div>
          <div className={s.fieldRow}>
            <label className={s.field}><span className={s.label}>Alias</span><input name="alias" className={s.input} defaultValue={catalog.bank?.alias} maxLength={160} /></label>
            <label className={s.field}><span className={s.label}>CBU / CVU</span><input name="cbu" className={s.input} defaultValue={catalog.bank?.cbu} maxLength={22} inputMode="numeric" pattern="\d{22}" title="22 dígitos" /></label>
          </div>
        </div>
      </section>
      <section className={s.card}>
        <div className={s.cardHeader}><div><h2 className={s.cardTitle}>WhatsApp de consultas</h2><p className={s.cardDesc}>Opcional. Muestra un botón de WhatsApp en la página principal, en las preguntas frecuentes y en el panel de cada cliente.</p></div><Icon name="message" size={20} className={s.navTrail} /></div>
        <label className={s.field}><span className={s.label}>Número <em>· con código de país, sin el +</em></span>
          <input name="contact_whatsapp" className={s.input} defaultValue={catalog.bank?.contact_whatsapp} maxLength={24} inputMode="tel" placeholder="5491123456789" />
        </label>
        <p className={s.hint}>En Argentina: 54 + 9 + código de área sin 0 + número sin 15. Dejalo vacío para ocultar el botón.</p>
      </section>
      {error && <p className={s.formError} role="alert"><Icon name="alert" size={16} />{error}</p>}
      <div className={s.formActions}>
        <button className={s.btnPrimary} disabled={busy}>{busy ? <><span className={s.spinner} />Guardando…</> : <><Icon name="check" size={16} />{dirty ? 'Guardar cambios' : 'Guardar configuración'}</>}</button>
      </div>
    </form>
  </div>
}
