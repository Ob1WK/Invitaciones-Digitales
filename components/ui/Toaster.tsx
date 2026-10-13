'use client'
import { useEffect, useRef, useState } from 'react'
import type { ConfirmOptions, ToastTone } from '@/lib/toast'
import Icon from './Icon'
import s from './ui.module.css'

type ToastItem = { id: number; message: string; tone: ToastTone }
type PendingConfirm = ConfirmOptions & { resolve: (value: boolean) => void }

const ICONS = { success: 'check', error: 'alert', info: 'info' } as const

export default function Toaster() {
  const [toasts, setToasts] = useState<ToastItem[]>([])
  const [pending, setPending] = useState<PendingConfirm | null>(null)
  const dialog = useRef<HTMLDialogElement>(null)
  const nextId = useRef(0)

  useEffect(() => {
    function onToast(event: Event) {
      const { message, tone } = (event as CustomEvent<{ message: string; tone: ToastTone }>).detail
      const id = ++nextId.current
      setToasts(list => [...list.slice(-3), { id, message, tone }])
      setTimeout(() => setToasts(list => list.filter(item => item.id !== id)), tone === 'error' ? 6500 : 4200)
    }
    function onConfirm(event: Event) {
      setPending((event as CustomEvent<PendingConfirm>).detail)
    }
    window.addEventListener('app:toast', onToast)
    window.addEventListener('app:confirm', onConfirm)
    return () => {
      window.removeEventListener('app:toast', onToast)
      window.removeEventListener('app:confirm', onConfirm)
    }
  }, [])

  useEffect(() => {
    if (pending && dialog.current && !dialog.current.open) dialog.current.showModal()
  }, [pending])

  function answer(value: boolean) {
    pending?.resolve(value)
    setPending(null)
    dialog.current?.close()
  }

  return <>
    <div className={s.toasts} aria-live="polite">
      {toasts.map(item => (
        <div key={item.id} className={s.toast} data-tone={item.tone} role={item.tone === 'error' ? 'alert' : 'status'}>
          <span className={s.toastIcon}><Icon name={ICONS[item.tone]} size={16} /></span>
          <p>{item.message}</p>
          <button type="button" aria-label="Cerrar aviso" onClick={() => setToasts(list => list.filter(t => t.id !== item.id))}><Icon name="close" size={14} /></button>
        </div>
      ))}
    </div>
    <dialog ref={dialog} className={s.dialog} onCancel={e => { e.preventDefault(); answer(false) }} onClick={e => { if (e.target === e.currentTarget) answer(false) }}>
      {pending && <div className={s.dialogBody}>
        <span className={s.dialogIcon} data-tone={pending.tone ?? 'default'}><Icon name={pending.tone === 'danger' ? 'trash' : 'info'} size={20} /></span>
        <h2>{pending.title}</h2>
        {pending.message && <p>{pending.message}</p>}
        <div className={s.dialogActions}>
          <button type="button" className={s.dialogCancel} onClick={() => answer(false)}>{pending.cancelLabel ?? 'Cancelar'}</button>
          <button type="button" className={s.dialogConfirm} data-tone={pending.tone ?? 'default'} onClick={() => answer(true)} autoFocus>{pending.confirmLabel ?? 'Confirmar'}</button>
        </div>
      </div>}
    </dialog>
  </>
}
