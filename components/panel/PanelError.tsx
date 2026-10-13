'use client'
import { useEffect } from 'react'
import Link from 'next/link'
import Icon from '@/components/ui/Icon'
import s from './panel.module.css'

export default function PanelError({ error, unstable_retry, home }: { error: Error & { digest?: string }; unstable_retry: () => void; home: string }) {
  useEffect(() => { console.error(error) }, [error])
  return (
    <div className={s.page}>
      <div className={s.errorBox} role="alert">
        <span className={s.emptyIcon}><Icon name="alert" size={26} /></span>
        <h1>No pudimos cargar esta sección</h1>
        <p>Puede ser un problema momentáneo de conexión. Tus datos están guardados; probá de nuevo en unos segundos.</p>
        {error.digest && <p className={s.hint}>Código: {error.digest}</p>}
        <div className={s.formActions} style={{ justifyContent: 'center', marginTop: 8 }}>
          <Link href={home} className={s.btnGhost}>Ir al inicio del panel</Link>
          <button type="button" className={s.btnPrimary} onClick={() => unstable_retry()}><Icon name="refresh" size={16} />Reintentar</button>
        </div>
      </div>
    </div>
  )
}
