'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import styles from './login.module.css'

export default function LoginPage() {
  const [email, setEmail] = useState('')
  const [sent, setSent] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError('')

    const supabase = createClient()
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: { emailRedirectTo: `${window.location.origin}/auth/callback` },
    })

    if (error) {
      setError('No pudimos enviar el link. Verificá que el email sea correcto.')
    } else {
      setSent(true)
    }
    setLoading(false)
  }

  return (
    <div className={styles.page}>
      <div className={styles.card}>
        <div className={styles.logo}>
          <span className={styles.logoSymbol}>✦</span>
          <div>
            <p className={styles.logoTop}>INVITACIONES</p>
            <p className={styles.logoBottom}>DIGITALES</p>
          </div>
        </div>

        {sent ? (
          <div className={styles.success}>
            <div className={styles.successIcon}>✉️</div>
            <h2>¡Revisá tu email!</h2>
            <p>Te enviamos un link mágico a <strong>{email}</strong>.<br />Hacé click en él para ingresar.</p>
            <button className={styles.btnBack} onClick={() => setSent(false)}>
              Usar otro email
            </button>
          </div>
        ) : (
          <>
            <h1 className={styles.title}>Ingresá a tu panel</h1>
            <p className={styles.subtitle}>Te enviamos un link a tu email para entrar sin contraseña.</p>
            <form onSubmit={handleSubmit} className={styles.form}>
              <label className={styles.label} htmlFor="email">Tu email</label>
              <input
                id="email"
                type="email"
                required
                placeholder="hola@ejemplo.com"
                value={email}
                onChange={e => setEmail(e.target.value)}
                className={styles.input}
              />
              {error && <p className={styles.error}>{error}</p>}
              <button type="submit" className={styles.btn} disabled={loading}>
                {loading ? 'Enviando...' : 'Enviar link ♡'}
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  )
}
