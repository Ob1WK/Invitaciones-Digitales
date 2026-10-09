'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import styles from './login.module.css'

export default function LoginPage() {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError('')

    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      })
      const data = await response.json().catch(() => null)
      if (!response.ok) {
        setError(data?.error ?? 'No pudimos iniciar sesión. Intentá nuevamente.')
        return
      }
      router.replace(data.destination)
      router.refresh()
    } catch {
      setError('No pudimos conectar con el servidor. Intentá nuevamente en unos minutos.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className={styles.page}>
      <div className={styles.card}>
        <Link href="/" className={styles.backLink} aria-label="Volver al inicio">
          ← Volver al inicio
        </Link>
        <div className={styles.logo}>
          <span className={styles.logoSymbol}>✦</span>
          <div>
            <p className={styles.logoTop}>INVITACIONES</p>
            <p className={styles.logoBottom}>DIGITALES</p>
          </div>
        </div>

        <h1 className={styles.title}>Ingresá a tu panel</h1>
        <p className={styles.subtitle}>Ingresá tus credenciales para administrar tus invitaciones.</p>
        
        <form onSubmit={handleSubmit} className={styles.form}>
          <div className={styles.formGroup}>
            <label className={styles.label} htmlFor="email">Email</label>
            <input
              id="email"
              type="email"
              required
              autoComplete="email"
              placeholder="hola@ejemplo.com"
              value={email}
              onChange={e => setEmail(e.target.value)}
              className={styles.input}
            />
          </div>

          <div className={styles.formGroup}>
            <label className={styles.label} htmlFor="password">Contraseña</label>
            <input
              id="password"
              type="password"
              required
              autoComplete="current-password"
              placeholder="••••••••"
              value={password}
              onChange={e => setPassword(e.target.value)}
              className={styles.input}
            />
          </div>

          {error && <p className={styles.error} role="alert">{error}</p>}
          
          <button type="submit" className={styles.btn} disabled={loading}>
            {loading ? 'Ingresando...' : 'Entrar ♡'}
          </button>
        </form>
        <p className={styles.subtitle}>¿Todavía no tenés cuenta? <Link href="/registro">Creá tu cuenta gratis</Link></p>
      </div>
    </div>
  )
}
