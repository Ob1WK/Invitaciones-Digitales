import Link from 'next/link'
import { LEGAL_UPDATED } from '@/lib/site'
import s from './legal.module.css'

export default function LegalPage({ title, children }: { title: string; children: React.ReactNode }) {
  return <div className={s.page}>
    <div className={s.bar}>
      <Link href="/" className={s.brand}>✦ INVITACIONES DIGITALES</Link>
      <Link href="/registro">Crear cuenta</Link>
    </div>
    <main className={s.doc}>
      <h1>{title}</h1>
      <p className={s.updated}>Última actualización: {LEGAL_UPDATED}</p>
      {children}
      <nav className={s.nav} aria-label="Documentos legales">
        <Link href="/terminos">Términos y condiciones</Link>
        <Link href="/privacidad">Política de privacidad</Link>
        <Link href="/">Volver al inicio</Link>
      </nav>
    </main>
  </div>
}
