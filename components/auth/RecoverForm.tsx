'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { sendJson } from '@/lib/request'
import Icon from '@/components/ui/Icon'
import s from './auth.module.css'

// Dos pasos de la recuperación: pedir el enlace por email (forgot) y elegir la contraseña nueva (reset).
export default function RecoverForm({ mode, token = '' }: { mode: 'forgot' | 'reset'; token?: string }) {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [sent, setSent] = useState(false)

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setBusy(true); setError('')
    try {
      if (mode === 'forgot') {
        await sendJson('/api/auth/forgot', 'POST', { email })
        setSent(true)
      } else {
        const data = await sendJson<{ destination: string }>('/api/auth/reset', 'POST', { token, password })
        router.replace(data.destination || '/dashboard')
        router.refresh()
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No pudimos completar la acción. Intentá nuevamente.')
    } finally { setBusy(false) }
  }

  if (sent) return <p className={s.notice} role="status"><Icon name="check" size={18} /><span>Si hay una cuenta con <strong>{email}</strong>, te enviamos un enlace para elegir una contraseña nueva. Revisá también la carpeta de spam.</span></p>

  return (
    <form className={s.form} onSubmit={submit}>
      {mode === 'forgot'
        ? <div className={s.field}>
            <label className={s.label} htmlFor="email">Email de tu cuenta</label>
            <div className={s.control}><Icon name="mail" size={17} />
              <input id="email" name="email" className={s.input} type="email" required maxLength={254} autoComplete="email" autoFocus placeholder="hola@ejemplo.com" value={email} onChange={e => setEmail(e.target.value)} />
            </div>
          </div>
        : <div className={s.field}>
            <label className={s.label} htmlFor="password">Contraseña nueva</label>
            <div className={s.control}><Icon name="lock" size={17} />
              <input id="password" name="password" className={s.input} type="password" required minLength={8} maxLength={72} autoComplete="new-password" autoFocus value={password} onChange={e => setPassword(e.target.value)} />
            </div>
            <span className={s.rule} data-ok={password.length >= 8 || undefined}><Icon name="check" size={14} />Al menos 8 caracteres</span>
          </div>}
      {error && <p className={s.error} role="alert"><Icon name="alert" size={16} />{error}</p>}
      <button type="submit" className={s.submit} disabled={busy}>
        {busy ? <><span className={s.spinner} />Enviando…</> : <>{mode === 'forgot' ? 'Enviarme el enlace' : 'Guardar contraseña'}<Icon name="arrowRight" size={17} /></>}
      </button>
    </form>
  )
}
