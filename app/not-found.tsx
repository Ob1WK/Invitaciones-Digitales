import Link from 'next/link'
import s from './status.module.css'

export default function NotFound() {
  return (
    <main className={s.page}>
      <span className={s.mark} aria-hidden="true">✦</span>
      <p className={s.code}>Error 404</p>
      <h1>No encontramos esta página</h1>
      <p>Si buscabas una invitación, puede que el enlace esté incompleto o que todavía no esté publicada. Pedile el enlace nuevamente a quien te invitó.</p>
      <div className={s.actions}>
        <Link href="/" className={s.primary}>Ir al inicio</Link>
        <Link href="/login" className={s.ghost}>Ingresar a mi panel</Link>
      </div>
    </main>
  )
}
