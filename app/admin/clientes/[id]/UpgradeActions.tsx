'use client'
import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { sendJson } from '@/lib/request'
import { confirmAction, toast } from '@/lib/toast'
import Icon from '@/components/ui/Icon'
import s from '@/components/panel/panel.module.css'

export default function UpgradeActions({ clientId, reported }: { clientId: string; reported: boolean }) {
  const router = useRouter()
  const [busy, setBusy] = useState(false)
  const [, refresh] = useTransition()

  async function act(action: 'approve' | 'reject') {
    const ok = await confirmAction(action === 'approve'
      ? { title: '¿Aprobar la mejora de plan?', message: 'Se actualiza el plan y se suman las nuevas funciones. Confirmá que ya viste la transferencia de la diferencia.', confirmLabel: 'Aprobar mejora' }
      : { title: '¿Descartar la mejora?', message: 'El cliente conserva su plan actual y puede volver a pedirla.', confirmLabel: 'Descartar', tone: 'danger' })
    if (!ok) return
    setBusy(true)
    try {
      await sendJson(`/api/admin/clients/${clientId}/upgrade`, 'PATCH', { action })
      toast(action === 'approve' ? 'Plan actualizado.' : 'Mejora descartada.', 'success')
      refresh(() => router.refresh())
    } catch (error) { toast(error instanceof Error ? error.message : 'No se pudo completar la acción.', 'error') }
    finally { setBusy(false) }
  }

  return <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 14 }}>
    <button type="button" className={s.btnPrimary} disabled={busy || !reported} title={!reported ? 'El cliente todavía no avisó el pago' : undefined} onClick={() => void act('approve')}>
      {busy ? <span className={s.spinner} /> : <Icon name="check" size={15} />}Aprobar mejora
    </button>
    <button type="button" className={s.btnGhost} disabled={busy} onClick={() => void act('reject')}>Descartar</button>
  </div>
}
