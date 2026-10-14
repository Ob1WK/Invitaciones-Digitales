'use client'
import { useEffect, useRef, useState } from 'react'
import { Icon } from './Decor'
import s from './invitation.module.css'

// Galería de fotos de la invitación. El estilo lo elige el cliente; todos abren las fotos a pantalla completa.
export default function Gallery({ photos, style, eventName }: { photos: string[]; style: string; eventName: string }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const track = useRef<HTMLDivElement>(null)
  const [open, setOpen] = useState(0)
  const [slide, setSlide] = useState(0)
  const [shown, setShown] = useState(false)
  const total = photos.length
  const layout = ['carousel', 'mosaic', 'masonry', 'polaroid', 'grid'].includes(style) ? style : 'carousel'

  function view(index: number) {
    setOpen(index)
    const element = dialog.current
    if (element && !element.open) element.showModal()
    setShown(true)
  }
  const step = (delta: number) => setOpen(current => (current + delta + total) % total)

  // Con la foto ampliada, la página de fondo no se desplaza.
  useEffect(() => {
    if (!shown) return
    const previous = document.documentElement.style.overflow
    document.documentElement.style.overflow = 'hidden'
    return () => { document.documentElement.style.overflow = previous }
  }, [shown])

  // El carrusel avisa qué foto está centrada para marcar el punto activo.
  useEffect(() => {
    const element = track.current
    if (!element || layout !== 'carousel') return
    const onScroll = () => {
      const first = element.firstElementChild as HTMLElement | null
      if (!first) return
      const width = first.getBoundingClientRect().width + 12
      setSlide(Math.min(total - 1, Math.max(0, Math.round(element.scrollLeft / width))))
    }
    element.addEventListener('scroll', onScroll, { passive: true })
    return () => element.removeEventListener('scroll', onScroll)
  }, [layout, total])

  function scrollTo(index: number) {
    const element = track.current
    const target = element?.children[index] as HTMLElement | undefined
    if (element && target) element.scrollTo({ left: target.offsetLeft - element.offsetLeft - (element.clientWidth - target.clientWidth) / 2, behavior: 'smooth' })
  }

  const thumb = (url: string, index: number) => (
    <button type="button" key={url + index} className={s.galleryItem} onClick={() => view(index)} aria-label={`Ver foto ${index + 1} de ${total}`}>
      <img src={url} alt={`${eventName}: foto ${index + 1}`} loading="lazy" decoding="async" />
    </button>
  )

  return <div className={s.gallery} data-layout={layout}>
    {layout === 'carousel'
      ? <>
          <div ref={track} className={s.galleryTrack}>{photos.map(thumb)}</div>
          {total > 1 && <div className={s.galleryNav}>
            <button type="button" onClick={() => scrollTo(Math.max(0, slide - 1))} aria-label="Foto anterior" disabled={slide === 0}><span style={{ display: 'inline-block', rotate: '90deg' }}><Icon name="down" size={18} /></span></button>
            <div className={s.galleryDots} aria-hidden="true">{photos.map((_, i) => <i key={i} data-active={i === slide || undefined} />)}</div>
            <button type="button" onClick={() => scrollTo(Math.min(total - 1, slide + 1))} aria-label="Foto siguiente" disabled={slide === total - 1}><span style={{ display: 'inline-block', rotate: '-90deg' }}><Icon name="down" size={18} /></span></button>
          </div>}
        </>
      : <div className={s.galleryBoard}>{photos.map(thumb)}</div>}

    <dialog ref={dialog} className={s.lightbox} aria-label="Galería de fotos"
      onClose={() => setShown(false)}
      onClick={e => { if (e.target === e.currentTarget) e.currentTarget.close() }}
      onKeyDown={e => { if (e.key === 'ArrowRight') step(1); if (e.key === 'ArrowLeft') step(-1) }}>
      <button type="button" className={s.lightboxClose} onClick={() => dialog.current?.close()} aria-label="Cerrar"><Icon name="close" size={20} /></button>
      {total > 1 && <button type="button" className={s.lightboxPrev} onClick={() => step(-1)} aria-label="Foto anterior"><span style={{ display: 'inline-block', rotate: '90deg' }}><Icon name="down" size={22} /></span></button>}
      <img src={photos[open]} alt={`${eventName}: foto ${open + 1}`} />
      {total > 1 && <button type="button" className={s.lightboxNext} onClick={() => step(1)} aria-label="Foto siguiente"><span style={{ display: 'inline-block', rotate: '-90deg' }}><Icon name="down" size={22} /></span></button>}
      <p className={s.lightboxCount}>{open + 1} / {total}</p>
    </dialog>
  </div>
}
