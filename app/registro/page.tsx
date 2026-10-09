'use client'
import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import s from '../login/login.module.css'
export default function Register() {
  const router = useRouter()
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); setBusy(true); setError('')
    const form = new FormData(e.currentTarget)
    try {
      const res = await fetch('/api/auth/register', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(Object.fromEntries(form)) })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error)
      router.replace('/dashboard'); router.refresh()
    } catch (err) { setError(err instanceof Error ? err.message : 'No pudimos conectar. Intentá nuevamente.') }
    finally { setBusy(false) }
  }
  return <div className={s.page}><div className={s.card}>
    <Link className={s.backLink} href="/">← Volver al inicio</Link>
    <h1 className={s.title}>Tu celebración empieza acá</h1>
    <p className={s.subtitle}>Creá tu cuenta gratis para ver los planes y elegir tu diseño.</p>
    <form className={s.form} onSubmit={submit}>
      <label className={s.label}>Nombre<input name="name" className={s.input} required minLength={2} maxLength={120} autoComplete="name" /></label>
      <label className={s.label}>Email<input name="email" className={s.input} required type="email" maxLength={254} autoComplete="email" /></label>
      <label className={s.label}>Contraseña<input name="password" className={s.input} required type="password" minLength={8} maxLength={72} autoComplete="new-password" /></label>
      <p>Al menos 8 caracteres.</p>{error && <p role="alert" className={s.error}>{error}</p>}
      <button className={s.btn} disabled={busy}>{busy ? 'Creando cuenta…' : 'Crear cuenta y ver planes'}</button>
      <Link href="/login" className={s.backLink}>Ya tengo una cuenta →</Link>
    </form></div></div>
}
