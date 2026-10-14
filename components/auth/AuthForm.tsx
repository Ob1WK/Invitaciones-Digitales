'use client'
import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { sendJson } from '@/lib/request'
import { track } from '@/lib/analytics'
import Icon from '@/components/ui/Icon'
import { readOrigin } from '@/components/OriginCapture'
import { HEARD_FROM } from '@/lib/origin'
import s from './auth.module.css'

function PasswordInput({ value, onChange, autoComplete, minLength }: { value: string; onChange: (v: string) => void; autoComplete: string; minLength?: number }) {
  const [visible, setVisible] = useState(false)
  return <div className={s.control}>
    <Icon name="lock" size={17} />
    <input id="password" name="password" className={s.input} data-password type={visible ? 'text' : 'password'} required minLength={minLength} maxLength={72}
      autoComplete={autoComplete} value={value} onChange={e => onChange(e.target.value)} />
    <button type="button" className={s.reveal} onClick={() => setVisible(v => !v)} aria-label={visible ? 'Ocultar contraseña' : 'Mostrar contraseña'} aria-pressed={visible}>
      <Icon name={visible ? 'eyeOff' : 'eye'} size={17} />
    </button>
  </div>
}

export default function AuthForm({ mode }: { mode: 'login' | 'register' }) {
  const router = useRouter()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [trap, setTrap] = useState('')
  const [accepted, setAccepted] = useState(false)
  const [heard, setHeard] = useState('')
  const register = mode === 'register'

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setBusy(true); setError('')
    try {
      const data = register
        ? await sendJson('/api/auth/register', 'POST', { name, email, password, website: trap, terms: accepted, heard: heard || undefined, origin: readOrigin() ?? undefined })
        : await sendJson<{ destination: string }>('/api/auth/login', 'POST', { email, password })
      if (register) track('Registro', heard ? { origen: heard } : undefined)
      // Quien se registra va directo a armar su invitación (el pago se pide al publicar).
      router.replace('destination' in data && typeof data.destination === 'string' ? data.destination : register ? '/dashboard/editar' : '/dashboard')
      router.refresh()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No pudimos conectar. Intentá nuevamente.')
      setBusy(false)
    }
  }

  return (
    <form className={s.form} onSubmit={submit}>
      {register && <div className={s.field}>
        <label className={s.label} htmlFor="name">Tu nombre</label>
        <div className={s.control}><Icon name="user" size={17} />
          <input id="name" name="name" className={s.input} required minLength={2} maxLength={120} autoComplete="name" autoFocus placeholder="Sofía Martínez" value={name} onChange={e => setName(e.target.value)} />
        </div>
      </div>}
      <div className={s.field}>
        <label className={s.label} htmlFor="email">Email</label>
        <div className={s.control}><Icon name="mail" size={17} />
          <input id="email" name="email" className={s.input} type="email" required maxLength={254} autoComplete="email" autoFocus={!register} placeholder="hola@ejemplo.com" value={email} onChange={e => setEmail(e.target.value)} />
        </div>
      </div>
      <div className={s.field}>
        <label className={s.label} htmlFor="password">Contraseña</label>
        <PasswordInput value={password} onChange={setPassword} autoComplete={register ? 'new-password' : 'current-password'} minLength={register ? 8 : undefined} />
        {!register && <Link href="/olvide" className={s.forgot}>¿Olvidaste tu contraseña?</Link>}
        {register && <span className={s.rule} data-ok={password.length >= 8 || undefined}><Icon name="check" size={14} />Al menos 8 caracteres</span>}
      </div>
      {register && <div className={s.field}>
        <label className={s.label} htmlFor="heard">¿Cómo nos conociste? <small>Opcional</small></label>
        <div className={s.control}><Icon name="sparkle" size={17} />
          <select id="heard" name="heard" className={s.input} value={heard} onChange={e => setHeard(e.target.value)}>
            <option value="">Elegí una opción</option>
            {HEARD_FROM.map(item => <option key={item.id} value={item.id}>{item.label}</option>)}
          </select>
        </div>
      </div>}
      {register && <div className={s.trap} aria-hidden="true"><label>Sitio web<input tabIndex={-1} autoComplete="off" value={trap} onChange={e => setTrap(e.target.value)} /></label></div>}
      {register && <label className={s.consent}>
        <input type="checkbox" required checked={accepted} onChange={e => setAccepted(e.target.checked)} />
        <span>Acepto los <Link href="/terminos" target="_blank">términos y condiciones</Link> y la <Link href="/privacidad" target="_blank">política de privacidad</Link>.</span>
      </label>}
      {error && <p className={s.error} role="alert"><Icon name="alert" size={16} />{error}</p>}
      <button type="submit" className={s.submit} disabled={busy}>
        {busy ? <><span className={s.spinner} />{register ? 'Creando tu cuenta…' : 'Ingresando…'}</> : <>{register ? 'Crear cuenta y armar mi invitación' : 'Ingresar'}<Icon name="arrowRight" size={17} /></>}
      </button>
      {register && <p className={s.fine}>Crear la cuenta y armar tu invitación es gratis. Elegís el plan y pagás recién cuando querés publicarla.</p>}
    </form>
  )
}
