'use client'
import { useState } from 'react'
import { PLANS } from '@/lib/catalog'
import { sendJson } from '@/lib/request'
import { confirmAction, toast } from '@/lib/toast'
import Icon from '@/components/ui/Icon'
import s from '@/components/panel/panel.module.css'

// Visible solo cuando el administrador está dentro de su cuenta de prueba.
export default function SandboxBar({ status, hasPlan }: { status: string; hasPlan: boolean }) {
  const [busy, setBusy] = useState(false)
  const [plan, setPlan] = useState('full')

  async function act(action: 'approve' | 'suspend' | 'reset' | 'exit', body: object = {}) {
    setBusy(true)
    try {
      const data = await sendJson<{ destination?: string }>('/api/admin/sandbox', 'POST', { action, ...body })
      // Navegación completa: así el panel, el menú y el estado se arman de nuevo con los datos actuales.
      if (data.destination) { window.location.assign(data.destination); return }
      toast({ approve: 'Pago aprobado: la invitación quedó habilitada.', suspend: 'Invitación suspendida.', reset: 'Sandbox reiniciado.', exit: '' }[action], 'success')
      window.location.reload()
    } catch (error) { toast(error instanceof Error ? error.message : 'No pudimos completar la acción.', 'error'); setBusy(false) }
  }

  async function reset() {
    const ok = await confirmAction({ title: '¿Reiniciar el sandbox?', message: 'Se borran el pedido, la invitación, los invitados y los regalos de la cuenta de prueba.', confirmLabel: 'Reiniciar', tone: 'danger' })
    if (ok) void act('reset')
  }

  const approved = status === 'approved'

  return <div className={s.sandboxBar} role="region" aria-label="Modo sandbox">
    <span><strong>Sandbox:</strong> estás probando como cliente. Nada de acá cuenta en tus estadísticas ni manda avisos.</span>
    <div className={s.sandboxActions}>
      {!approved && !hasPlan && <select className={`${s.select} ${s.sm}`} value={plan} onChange={e => setPlan(e.target.value)} aria-label="Plan a habilitar" style={{ width: 'auto' }}>
        {PLANS.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
      </select>}
      {approved
        ? <button type="button" className={`${s.btnGhost} ${s.sm}`} onClick={() => void act('suspend')} disabled={busy}><Icon name="lock" size={14} />Suspender</button>
        : <button type="button" className={`${s.btnSoft} ${s.sm}`} onClick={() => void act('approve', hasPlan ? {} : { plan })} disabled={busy}><Icon name="check" size={14} />{hasPlan ? 'Aprobar pago' : 'Habilitar con este plan'}</button>}
      <button type="button" className={`${s.btnGhost} ${s.sm}`} onClick={() => void reset()} disabled={busy}><Icon name="refresh" size={14} />Reiniciar</button>
      <button type="button" className={`${s.btnPrimary} ${s.sm}`} onClick={() => void act('exit')} disabled={busy}><Icon name="arrowLeft" size={14} />Volver al admin</button>
    </div>
  </div>
}
