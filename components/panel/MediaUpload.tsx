'use client'
import { useRef, useState } from 'react'
import { compressImage } from '@/lib/image-compress'
import { httpUrl } from '@/lib/catalog'
import { toast } from '@/lib/toast'
import Icon from '@/components/ui/Icon'
import s from './panel.module.css'

type Props = {
  kind: 'photo' | 'audio' | 'gift'
  label: string
  value: string
  onChange: (url: string) => void
  hint?: string
  optional?: boolean
}

const MAX_SIDE = { photo: 1600, gift: 900 } as const

// Subida directa de una foto o canción. Las fotos se reducen en el navegador; el enlace manual queda como alternativa.
export default function MediaUpload({ kind, label, value, onChange, hint, optional }: Props) {
  const input = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)
  const [showLink, setShowLink] = useState(false)
  const url = httpUrl(value)
  const isAudio = kind === 'audio'
  const uploaded = value.startsWith('/api/media/')

  async function pick(file: File | undefined) {
    if (!file) return
    setBusy(true)
    try {
      let body: Blob = file
      if (!isAudio) {
        if (!file.type.startsWith('image/')) throw new Error('Elegí una imagen (JPG, PNG o WebP).')
        body = await compressImage(file, MAX_SIDE[kind as 'photo' | 'gift'])
      } else if (!/audio\/(mpeg|mp3|mp4|x-m4a|aac)/.test(file.type) && !/\.(mp3|m4a)$/i.test(file.name)) {
        throw new Error('Subí un archivo MP3 o M4A.')
      }
      const res = await fetch(`/api/dashboard/media?kind=${kind}`, { method: 'POST', body })
      const data = await res.json().catch(() => null)
      if (!res.ok) throw new Error(data?.error || (res.status === 413 ? 'El archivo pesa demasiado.' : 'No pudimos subir el archivo.'))
      onChange(data.url)
      toast(isAudio ? 'Música cargada. Guardá para publicarla.' : 'Foto cargada. Guardá para publicarla.', 'success')
    } catch (error) {
      toast(error instanceof Error ? error.message : 'No pudimos subir el archivo.', 'error')
    } finally {
      setBusy(false)
      if (input.current) input.current.value = ''
    }
  }

  return <div className={s.field}>
    <span className={s.label}>{label}{optional && <em> · opcional</em>}</span>
    {url && !isAudio && <div role="img" aria-label={`Vista de: ${label}`} style={{ height: kind === 'gift' ? 120 : 160, borderRadius: 12, background: `center / cover no-repeat url(${JSON.stringify(url)}), var(--paper-2)` }} />}
    {url && isAudio && <audio controls preload="none" src={url} style={{ width: '100%' }} />}
    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
      <button type="button" className={`${s.btnSoft} ${s.sm}`} disabled={busy} onClick={() => input.current?.click()}>
        {busy ? <><span className={s.spinner} />Subiendo…</> : <><Icon name="image" size={15} />{url ? 'Cambiar' : isAudio ? 'Subir canción' : 'Subir foto'}</>}
      </button>
      {url && <button type="button" className={`${s.btnGhost} ${s.sm}`} disabled={busy} onClick={() => onChange('')}>Quitar</button>}
      <button type="button" className={`${s.btnGhost} ${s.sm}`} onClick={() => setShowLink(v => !v)} aria-expanded={showLink}>Usar un enlace</button>
    </div>
    <input ref={input} type="file" hidden accept={isAudio ? 'audio/mpeg,audio/mp4,audio/x-m4a,.mp3,.m4a' : 'image/jpeg,image/png,image/webp'} onChange={e => void pick(e.target.files?.[0])} />
    {showLink && <input className={s.input} type="url" maxLength={2000} placeholder="https://…" value={uploaded ? '' : value} onChange={e => onChange(e.target.value)} aria-label={`${label}: enlace`} />}
    <span className={s.hint}>{hint}</span>
  </div>
}
