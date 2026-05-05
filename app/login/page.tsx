'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import styles from './login.module.css'

export default function LoginPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError('')

    const supabase = createClient()
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    })

    if (error) {
      console.error(error)
      setError(error.message === 'Invalid login credentials' 
        ? 'Email o contraseña incorrectos.' 
        : error.message)
      setLoading(false)
    } else {
      // El middleware se encarga de redireccionar al admin o dashboard
      window.location.href = '/admin'
    }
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

        <h1 className={styles.title}>Ingresá a tu panel</h1>
        <p className={styles.subtitle}>Ingresá tus credenciales para administrar tus invitaciones.</p>
        
        <form onSubmit={handleSubmit} className={styles.form}>
          <div className={styles.formGroup}>
            <label className={styles.label} htmlFor="email">Email</label>
            <input
              id="email"
              type="email"
              required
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
              placeholder="••••••••"
              value={password}
              onChange={e => setPassword(e.target.value)}
              className={styles.input}
            />
          </div>

          {error && <p className={styles.error}>{error}</p>}
          
          <button type="submit" className={styles.btn} disabled={loading}>
            {loading ? 'Ingresando...' : 'Entrar ♡'}
          </button>
        </form>
      </div>
    </div>
  )
}
