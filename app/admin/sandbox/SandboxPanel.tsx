'use client'
import { useState, useTransition } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { sendJson } from '@/lib/request'
import { confirmAction, toast } from '@/lib/toast'
import Icon from '@/components/ui/Icon'
import s from '@/components/panel/panel.module.css'

export default function SandboxPanel({ id, status, plan, price, coupon, slug, hasData }: {
  id: string
  status: { label: string; tone: string }
  plan: string | null
  price: string | null
  coupon: string | null
  slug: string | null
  hasData: boolean
}) {
  const router = useRouter()
  const [busy, setBusy] = useState<'enter' | 'reset' | null>(null)
  const [, refresh] = useTransition()

  async function enter() {
    setBusy('enter')
    try {
      const { destination } = await sendJson<{ destination: string }>('/api/admin/sandbox', 'POST', { action: 'enter' })
      // Navegación completa: el panel del cliente se arma desde cero con la nueva sesión.
      window.location.assign(destination)
    } catch (error) { toast(error instanceof Error ? error.message : 'No pudimos abrir el sandbox.', 'error'); setBusy(null) }
  }

  async function reset() {
    const ok = await confirmAction({ title: '¿Reiniciar el sandbox?', message: 'Se borran el pedido, la invitación, los invitados y los regalos de la cuenta de prueba. Queda como una cuenta recién creada.', confirmLabel: 'Reiniciar', tone: 'danger' })
    if (!ok) return
    setBusy('reset')
    try {
      await sendJson('/api/admin/sandbox', 'POST', { action: 'reset' })
      toast('Sandbox reiniciado.', 'success')
      refresh(() => router.refresh())
    } catch (error) { toast(error instanceof Error ? error.message : 'No pudimos reiniciar el sandbox.', 'error') }
    finally { setBusy(null) }
  }

  return <>
    <section className={`${s.card} ${s.highlight}`}>
      <div className={s.cardHeader}>
        <div><h2 className={s.cardTitle}>Tu cuenta de prueba</h2><p className={s.cardDesc}>No aparece en la lista de clientes ni en las estadísticas, no gasta cupones y no manda avisos ni emails.</p></div>
        <span className={s.badge} data-tone={status.tone}>{status.label}</span>
      </div>
      <dl className={s.infoList}>
        <div><dt>Plan</dt><dd>{plan ?? 'Todavía no eligió'}</dd></div>
        <div><dt>Importe</dt><dd>{price ?? '—'}{coupon ? ` · cupón ${coupon}` : ''}</dd></div>
      </dl>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 16 }}>
        <button type="button" className={s.btnPrimary} onClick={() => void enter()} disabled={busy !== null}>
          {busy === 'enter' ? <span className={s.spinner} /> : <Icon name="monitor" size={16} />}Entrar al sandbox
        </button>
        <Link href={`/admin/clientes/${id}`} className={s.btnGhost}><Icon name="card" size={16} />Ficha: aprobar pagos y mejoras</Link>
        {slug && <a href={`/${slug}`} target="_blank" rel="noreferrer" className={s.btnGhost}><Icon name="external" size={16} />Ver invitación publicada</a>}
        <button type="button" className={s.btnGhost} onClick={() => void reset()} disabled={busy !== null || !hasData}>
          {busy === 'reset' ? <span className={s.spinner} /> : <Icon name="refresh" size={16} />}Reiniciar
        </button>
      </div>
    </section>

    <section className={s.card}>
      <div className={s.cardHeader}><div><h2 className={s.cardTitle}>Cómo probar</h2></div><Icon name="info" size={20} className={s.navTrail} /></div>
      <ol className={s.hint} style={{ paddingLeft: 18, display: 'grid', gap: 6, fontSize: '.88rem' }}>
        <li>Entrá al sandbox: vas a ver el panel como lo ve un cliente nuevo, con una barra arriba para volver acá.</li>
        <li>Elegí un plan, probá un cupón y avisá el pago. Después, desde la barra, aprobalo con un clic o volvé acá y aprobalo desde la ficha, como harías con un cliente real.</li>
        <li>Con el pago aprobado se habilitan el editor, los invitados y los regalos según el plan. Reiniciá para empezar otra vez, por ejemplo con otro plan.</li>
      </ol>
    </section>
  </>
}
