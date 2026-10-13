import Link from 'next/link'
import Icon from '@/components/ui/Icon'
import s from './auth.module.css'

export default function AuthLayout({ title, subtitle, children, footer }: { title: string; subtitle: string; children: React.ReactNode; footer: React.ReactNode }) {
  return (
    <div className={s.page}>
      <aside className={s.visual}>
        <span className={s.glow} aria-hidden="true" />
        <Link href="/" className={s.brand}><span aria-hidden="true">✦</span><span><strong>INVITACIONES</strong><small>DIGITALES</small></span></Link>
        <div className={s.quote}>
          <h2>Cada detalle de tu evento, <em>en un solo lugar.</em></h2>
          <p>Diseñá tu invitación, recibí confirmaciones y organizá tu lista de regalos sin planillas ni mensajes perdidos.</p>
          <ul className={s.benefits}>
            <li><span>✓</span>Seis estilos y cinco aperturas animadas</li>
            <li><span>✓</span>Editor con vista previa en vivo</li>
            <li><span>✓</span>Confirmaciones y regalos ordenados</li>
          </ul>
        </div>
        <div className={s.card} aria-hidden="true"><span>❀</span><small>NOS CASAMOS</small><strong>Sofía <i>&</i> Juan</strong><b>CONFIRMAR ASISTENCIA</b></div>
      </aside>
      <main className={s.formSide}>
        <div className={s.formWrap}>
          <Link href="/" className={s.back}><Icon name="arrowLeft" size={15} />Volver al inicio</Link>
          <div className={s.heading}><h1>{title}</h1><p>{subtitle}</p></div>
          {children}
          <div className={s.switch}>{footer}</div>
        </div>
      </main>
    </div>
  )
}
