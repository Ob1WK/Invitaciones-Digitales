'use client'
import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { request } from '@/lib/request'
import { confirmAction, toast } from '@/lib/toast'
import Icon from '@/components/ui/Icon'
import s from '@/components/panel/panel.module.css'

type Client = { id: string; full_name: string | null; email: string; payment_status: string; plan_id: string | null }

// Acciones sobre un cliente. Llama a onChange para actualizar listas locales; si no, refresca la página.
export default function ClientActions({ client, compact = false, allowDelete = true, onChange, afterDelete }: {
  client: Client
  compact?: boolean
  allowDelete?: boolean
  onChange?: (patch: Partial<Client> | null) => void
  afterDelete?: string
}) {
  const router = useRouter()
  const [busy, setBusy] = useState(false)
  const [, startRefresh] = useTransition()
  const approved = client.payment_status === 'approved'
  const label = client.full_name?.trim() || client.email

  async function toggle() {
    const next = approved ? 'suspended' : 'approved'
    const ok = await confirmAction(approved
      ? { title: `¿Suspender la invitación de ${label}?`, message: 'La invitación deja de verse y el editor se pausa. Podés reactivarla cuando quieras.', confirmLabel: 'Suspender', tone: 'danger' }
      : { title: `¿Confirmar el pago de ${label}?`, message: 'Se habilita el editor y la invitación queda publicada.', confirmLabel: 'Confirmar y habilitar' })
    if (!ok) return
    setBusy(true)
    const res = await request(`/api/admin/clients/${client.id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ payment_status: next }) })
    setBusy(false)
    if (!res.ok) return
    toast(approved ? 'Invitación suspendida.' : 'Pago confirmado. La invitación ya está habilitada.', 'success')
    if (onChange) onChange({ payment_status: next })
    startRefresh(() => router.refresh())
  }

  async function remove() {
    const ok = await confirmAction({ title: `¿Eliminar a ${label}?`, message: `${client.email}\nSe borran su cuenta, su invitación, invitados y regalos. Esta acción no se puede deshacer.`, confirmLabel: 'Eliminar definitivamente', tone: 'danger' })
    if (!ok) return
    setBusy(true)
    const res = await request(`/api/admin/clients/${client.id}`, { method: 'DELETE' })
    setBusy(false)
    if (!res.ok) return
    toast('Cliente eliminado.', 'success')
    if (onChange) onChange(null)
    if (afterDelete) router.push(afterDelete)
    else startRefresh(() => router.refresh())
  }

  return <div className={s.cellActions} style={{ justifyContent: compact ? 'flex-end' : 'flex-start', flexWrap: 'wrap' }}>
    <button type="button" className={`${approved ? s.btnGhost : s.btnPrimary} ${s.sm}`} onClick={toggle} disabled={busy || !client.plan_id} title={!client.plan_id ? 'El cliente todavía no eligió un plan' : undefined}>
      {busy ? <span className={s.spinner} /> : <Icon name={approved ? 'lock' : 'check'} size={14} />}{approved ? 'Suspender' : compact ? 'Habilitar' : 'Confirmar pago y habilitar'}
    </button>
    {allowDelete && <button type="button" className={compact ? s.iconBtn : `${s.btnDanger} ${s.sm}`} data-tone="danger" onClick={remove} disabled={busy} aria-label={`Eliminar a ${label}`} title="Eliminar">
      <Icon name="trash" size={15} />{!compact && 'Eliminar'}
    </button>}
  </div>
}
