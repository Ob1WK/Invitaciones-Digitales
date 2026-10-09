'use client'
import { useState } from 'react'
import styles from './dashboard.module.css'

export default function CopyInviteLink({ slug }: { slug: string }) {
  const [copied, setCopied] = useState(false)
  const path = `/inv/${slug}`

  const copy = async () => {
    try { await navigator.clipboard.writeText(window.location.origin + path) }
    catch { alert('No pudimos copiar el enlace. Abrí la invitación y copialo desde la barra del navegador.'); return }
    setCopied(true)
    setTimeout(() => setCopied(false), 2500)
  }

  return (
    <div className={styles.inviteSection}>
      <h2 className={styles.sectionTitle}>Tu invitación digital</h2>
      <p className={styles.inviteDesc}>Compartí este link con tus invitados para que puedan ver la invitación.</p>
      <div className={styles.inviteBox}>
        <span className={styles.inviteUrl}>/inv/{slug}</span>
        <div className={styles.inviteActions}>
          <a href={path} target="_blank" rel="noreferrer" className={styles.btnGhost}>
            Abrir ↗
          </a>
          <button onClick={copy} className={styles.btnPrimary}>
            {copied ? '¡Copiado!' : 'Copiar link'}
          </button>
        </div>
      </div>
    </div>
  )
}
