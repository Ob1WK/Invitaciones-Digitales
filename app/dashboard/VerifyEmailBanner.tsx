'use client'
import { useState } from 'react'
import { sendJson } from '@/lib/request'
import { toast } from '@/lib/toast'
import Icon from '@/components/ui/Icon'
import s from '@/components/panel/panel.module.css'

// Aviso para quien todavía no confirmó su email: sin esto no recibiría avisos ni podría recuperar la contraseña.
export default function VerifyEmailBanner({ email }: { email: string }) {
  const [sent, setSent] = useState(false)
  const [busy, setBusy] = useState(false)
  async function resend() {
    setBusy(true)
    try { await sendJson('/api/auth/resend', 'POST'); setSent(true); toast('Te enviamos el enlace de confirmación.', 'success') }
    catch (error) { toast(error instanceof Error ? error.message : 'No pudimos enviarlo. Intentá nuevamente.', 'error') }
    finally { setBusy(false) }
  }
  return <div className={s.formNotice} role="status">
    <Icon name="mail" />
    <span><strong>Confirmá tu email.</strong> Te escribimos a {email} para avisarte cuando tu invitación esté lista y cuando tus invitados respondan.</span>
    <button type="button" className={`${s.btnSoft} ${s.sm}`} onClick={resend} disabled={busy || sent}>{sent ? 'Enviado' : 'Reenviar enlace'}</button>
  </div>
}
