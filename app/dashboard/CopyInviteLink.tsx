'use client'
import { useState, useSyncExternalStore } from 'react'
import Icon from '@/components/ui/Icon'
import { toast } from '@/lib/toast'
import s from '@/components/panel/panel.module.css'

const subscribe = () => () => {}

export default function CopyInviteLink({ slug, eventName }: { slug: string; eventName: string }) {
  const [copied, setCopied] = useState(false)
  const origin = useSyncExternalStore(subscribe, () => window.location.origin, () => process.env.NEXT_PUBLIC_APP_URL ?? '')
  const path = `/inv/${slug}`
  const url = origin + path

  async function copy() {
    try { await navigator.clipboard.writeText(url) }
    catch { toast('No pudimos copiar el enlace. Abrí la invitación y copialo desde la barra del navegador.', 'error'); return }
    setCopied(true)
    toast('Enlace copiado. ¡Ya podés compartirlo!', 'success')
    setTimeout(() => setCopied(false), 2500)
  }

  const whatsapp = 'https://wa.me/?text=' + encodeURIComponent(`¡Te invitamos a ${eventName}! Mirá la invitación y confirmá tu asistencia: ${url}`)

  return (
    <div className={s.share}>
      <div className={s.shareBox}>
        <Icon name="link" />
        <span className={s.shareUrl} title={url}>{url.replace(/^https?:\/\//, '')}</span>
        <div className={s.shareActions}>
          <button type="button" onClick={copy} className={`${s.btnPrimary} ${s.sm}`}>
            <Icon name={copied ? 'check' : 'copy'} size={15} />{copied ? 'Copiado' : 'Copiar'}
          </button>
        </div>
      </div>
      <div className={s.shareActions}>
        <a href={whatsapp} target="_blank" rel="noreferrer" className={`${s.btnSoft} ${s.sm}`}><Icon name="message" size={15} />Compartir por WhatsApp</a>
        <a href={path} target="_blank" rel="noreferrer" className={`${s.btnGhost} ${s.sm}`}><Icon name="eye" size={15} />Ver invitación</a>
      </div>
    </div>
  )
}
