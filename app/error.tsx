'use client'
import { useEffect } from 'react'
import Link from 'next/link'
import s from './status.module.css'

export default function Error({ error, unstable_retry }: { error: Error & { digest?: string }; unstable_retry: () => void }) {
  useEffect(() => { console.error(error) }, [error])
  return (
    <main className={s.page}>
      <span className={s.mark} aria-hidden="true">✦</span>
      <p className={s.code}>Algo salió mal</p>
      <h1>No pudimos mostrar esta página</h1>
      <p>Puede ser un problema momentáneo de conexión. Probá de nuevo en unos segundos.</p>
      <div className={s.actions}>
        <button type="button" onClick={() => unstable_retry()} className={s.primary}>Reintentar</button>
        <Link href="/" className={s.ghost}>Ir al inicio</Link>
      </div>
    </main>
  )
}
