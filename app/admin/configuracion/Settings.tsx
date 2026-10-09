'use client'
import { useState } from 'react'
import { PLANS } from '@/lib/catalog'
import type { getCatalog } from '@/lib/checkout'
import s from '../../dashboard/dashboard.module.css'
export default function Settings({ catalog }: { catalog: Awaited<ReturnType<typeof getCatalog>> }) {
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  async function save(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); setBusy(true); setMessage('')
    try {
      const res = await fetch('/api/admin/settings', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(Object.fromEntries(new FormData(e.currentTarget))) })
      const data = await res.json(); setMessage(res.ok ? 'Precios y datos de transferencia guardados. Los pedidos existentes conservan su importe.' : data.error)
    } catch { setMessage('No pudimos guardar los cambios.') } finally { setBusy(false) }
  }
  return <div className={s.page}><h1 className={s.pageTitle}>Precios y transferencias</h1>
    <p className={s.pageSubtitle}>Estos datos aparecen después del registro. No se puede realizar un pedido hasta que los completes.</p>
    <form className={s.formCard} onSubmit={save}>
      {PLANS.map(p => <label className={s.formLabel} key={p.id}>{p.detail} · ARS<input name={p.id} className={s.formInput} required type="number" min="0.01" step="0.01" defaultValue={catalog.plans.find(row => row.id === p.id)?.price ?? ''} /></label>)}
      {([['holder','Titular'],['bank','Banco'],['alias','Alias'],['cbu','CBU / CVU']] as const).map(([key,label]) => <label className={s.formLabel} key={key}>{label}<input name={key} className={s.formInput} defaultValue={catalog.bank[key]} maxLength={160} required={key === 'holder'} /></label>)}
      {message && <p role="status">{message}</p>}<button className={s.btnPrimary} disabled={busy}>{busy ? 'Guardando…' : 'Guardar configuración'}</button>
    </form></div>
}
