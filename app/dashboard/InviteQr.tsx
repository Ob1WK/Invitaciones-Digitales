'use client'
import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { qrMatrix } from '@/lib/qr'
import Icon from '@/components/ui/Icon'
import s from '@/components/panel/panel.module.css'

const subscribe = () => () => {}

// Código QR del enlace de la invitación: para imprimir en la tarjeta física, cartelería o una pantalla en el salón.
export default function InviteQr({ slug }: { slug: string }) {
  const origin = useSyncExternalStore(subscribe, () => window.location.origin, () => process.env.NEXT_PUBLIC_APP_URL ?? '')
  const url = `${origin}/${slug}`
  const [open, setOpen] = useState(false)
  const canvas = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const element = canvas.current
    if (!open || !element) return
    const matrix = qrMatrix(url)
    const quiet = 4
    const cell = Math.ceil(1024 / (matrix.length + quiet * 2))
    const side = cell * (matrix.length + quiet * 2)
    element.width = side; element.height = side
    const context = element.getContext('2d')
    if (!context) return
    context.fillStyle = '#ffffff'; context.fillRect(0, 0, side, side)
    context.fillStyle = '#111111'
    matrix.forEach((row, y) => row.forEach((dark, x) => { if (dark) context.fillRect((x + quiet) * cell, (y + quiet) * cell, cell, cell) }))
  }, [open, url])

  function download() {
    const element = canvas.current
    if (!element) return
    const link = document.createElement('a')
    link.href = element.toDataURL('image/png')
    link.download = `qr-${slug}.png`
    link.click()
  }

  return <div style={{ marginTop: 14 }}>
    <button type="button" className={`${s.btnGhost} ${s.sm}`} onClick={() => setOpen(v => !v)} aria-expanded={open}>
      <Icon name="qr" size={15} />{open ? 'Ocultar código QR' : 'Código QR'}
    </button>
    {open && <div style={{ marginTop: 12, display: 'grid', gap: 10, justifyItems: 'start' }}>
      <canvas ref={canvas} aria-label={`Código QR de ${url}`} role="img" style={{ width: 200, height: 200, borderRadius: 12, border: '1px solid var(--border)' }} />
      <button type="button" className={`${s.btnSoft} ${s.sm}`} onClick={download}><Icon name="download" size={15} />Descargar imagen (PNG)</button>
      <p className={s.hint}>Al escanearlo se abre tu invitación. Probalo con tu celular antes de imprimirlo.</p>
    </div>}
  </div>
}
