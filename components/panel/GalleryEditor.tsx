'use client'
import { useRef, useState } from 'react'
import { GALLERY_MAX, GALLERY_STYLES, httpUrl } from '@/lib/catalog'
import { compressImage } from '@/lib/image-compress'
import { toast } from '@/lib/toast'
import Icon from '@/components/ui/Icon'
import s from './panel.module.css'

type Props = {
  photos: string
  style: string
  title: string
  onPhotos: (value: string) => void
  onStyle: (value: string) => void
  onTitle: (value: string) => void
}

// Varias fotos para la invitación (por ejemplo, las de la sesión previa a la boda), con orden y estilo a elección.
export default function GalleryEditor({ photos, style, title, onPhotos, onStyle, onTitle }: Props) {
  const input = useRef<HTMLInputElement>(null)
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null)
  const list = photos.split('\n').map(line => line.trim()).filter(Boolean)
  const write = (next: string[]) => onPhotos(next.join('\n'))
  const current = style || 'carousel'

  async function add(files: FileList | null) {
    if (!files?.length) return
    const room = GALLERY_MAX - list.length
    const chosen = Array.from(files).filter(file => file.type.startsWith('image/')).slice(0, Math.max(0, room))
    if (files.length > chosen.length) toast(room <= 0 ? `La galería admite hasta ${GALLERY_MAX} fotos.` : `Se cargan ${chosen.length}: la galería admite hasta ${GALLERY_MAX} fotos.`, 'info')
    if (!chosen.length) { if (input.current) input.current.value = ''; return }
    const uploaded: string[] = []
    setProgress({ done: 0, total: chosen.length })
    try {
      for (const [index, file] of chosen.entries()) {
        const body = await compressImage(file, 1600, 0.8)
        const res = await fetch('/api/dashboard/media?kind=photo', { method: 'POST', body })
        const data = await res.json().catch(() => null)
        if (!res.ok) throw new Error(data?.error || 'No pudimos subir una de las fotos.')
        uploaded.push(data.url)
        setProgress({ done: index + 1, total: chosen.length })
      }
      toast(`${uploaded.length} ${uploaded.length === 1 ? 'foto cargada' : 'fotos cargadas'}. Guardá para publicarlas.`, 'success')
    } catch (error) {
      toast(error instanceof Error ? error.message : 'No pudimos subir las fotos.', 'error')
    } finally {
      if (uploaded.length) write([...list, ...uploaded])
      setProgress(null)
      if (input.current) input.current.value = ''
    }
  }

  const move = (index: number, delta: number) => {
    const target = index + delta
    if (target < 0 || target >= list.length) return
    const next = [...list];[next[index], next[target]] = [next[target], next[index]]
    write(next)
  }

  return <>
    <div className={s.field}>
      <span className={s.label}>Fotos <em>· {list.length} de {GALLERY_MAX}</em></span>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        <button type="button" className={`${s.btnSoft} ${s.sm}`} disabled={!!progress || list.length >= GALLERY_MAX} onClick={() => input.current?.click()}>
          {progress ? <><span className={s.spinner} />Subiendo {progress.done} de {progress.total}…</> : <><Icon name="image" size={15} />Subir fotos</>}
        </button>
        {list.length > 0 && <button type="button" className={`${s.btnGhost} ${s.sm}`} disabled={!!progress} onClick={() => write([])}>Quitar todas</button>}
      </div>
      <input ref={input} type="file" hidden multiple accept="image/jpeg,image/png,image/webp" onChange={e => void add(e.target.files)} />
      <span className={s.hint}>Podés elegir varias a la vez. Las ajustamos solas para que carguen rápido. Usá las flechas para cambiar el orden.</span>
    </div>

    {list.length > 0 && <ul className={s.galleryAdmin} aria-label="Fotos de la galería">
      {list.map((url, index) => <li key={url + index}>
        <span className={s.galleryThumb} role="img" aria-label={`Foto ${index + 1}`} style={{ backgroundImage: `url(${JSON.stringify(httpUrl(url))})` }} />
        <span className={s.galleryTools}>
          <button type="button" className={s.iconBtn} onClick={() => move(index, -1)} disabled={index === 0} aria-label={`Subir la foto ${index + 1}`} title="Mover antes"><Icon name="arrowLeft" size={15} /></button>
          <button type="button" className={s.iconBtn} onClick={() => move(index, 1)} disabled={index === list.length - 1} aria-label={`Bajar la foto ${index + 1}`} title="Mover después"><Icon name="arrowRight" size={15} /></button>
          <button type="button" className={s.iconBtn} data-tone="danger" onClick={() => write(list.filter((_, i) => i !== index))} aria-label={`Quitar la foto ${index + 1}`} title="Quitar"><Icon name="trash" size={15} /></button>
        </span>
      </li>)}
    </ul>}

    <div className={s.field} role="radiogroup" aria-label="Estilo de la galería">
      <span className={s.label}>Cómo se muestran</span>
      <div className={s.galleryStyles}>
        {GALLERY_STYLES.map(item => <label key={item.id} className={s.galleryStyle} data-active={current === item.id || undefined}>
          <input type="radio" name="gallery-style" value={item.id} checked={current === item.id} onChange={() => onStyle(item.id)} />
          <span className={s.galleryPreview} data-layout={item.id} aria-hidden="true"><i /><i /><i /><i /><i /><i /></span>
          <strong>{item.name}</strong>
          <small>{item.detail}</small>
        </label>)}
      </div>
    </div>

    <label className={s.field}><span className={s.label}>Título <em>· opcional</em></span>
      <input className={s.input} maxLength={80} value={title} placeholder="Galería" onChange={e => onTitle(e.target.value)} />
      <span className={s.hint}>Ej.: Nuestra historia, Antes del gran día.</span>
    </label>
  </>
}
