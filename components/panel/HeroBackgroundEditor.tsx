'use client'
import { HERO_BG_MODES, HERO_BG_POSITIONS, HERO_BG_VEILS, httpUrl } from '@/lib/catalog'
import MediaUpload from './MediaUpload'
import s from './panel.module.css'

type Props = {
  content: Record<string, string>
  onChange: (key: string, value: string) => void
}

// Foto que queda detrás de los nombres y la fecha de la portada: se sube una nueva o se elige entre las que ya están cargadas.
export default function HeroBackgroundEditor({ content, onChange }: Props) {
  const value = content.hero_bg_url ?? ''
  const current = httpUrl(value)
  const mode = HERO_BG_MODES.some(item => item.id === content.hero_bg_mode) ? content.hero_bg_mode : 'veil'
  const veil = HERO_BG_VEILS.some(item => item.id === content.hero_bg_veil) ? content.hero_bg_veil : 'medium'
  const position = HERO_BG_POSITIONS.some(item => item.id === content.hero_bg_pos) ? content.hero_bg_pos : 'center'

  // Las demás fotos de la invitación, sin repetidas ni la que ya está elegida como fondo.
  const loaded = [...new Set([content.photo_url, content.opening_photo_url, ...(content.gallery ?? '').split('\n')].map(line => httpUrl((line ?? '').trim())).filter(Boolean))]
    .filter(url => url !== current)

  return <>
    <MediaUpload kind="photo" label="Foto de fondo de la portada" optional value={value} onChange={url => onChange('hero_bg_url', url)}
      hint="Queda detrás de los nombres y la fecha. Mejor si es horizontal o con espacio libre; la ajustamos sola." />

    {loaded.length > 0 && <div className={s.field}>
      <span className={s.label}>O elegí una que ya cargaste</span>
      <ul className={s.photoPicks} aria-label="Fotos ya cargadas">
        {loaded.map((url, index) => <li key={url}>
          <button type="button" className={s.photoPick} style={{ backgroundImage: `url(${JSON.stringify(url)})` }} onClick={() => onChange('hero_bg_url', url)} aria-label={`Usar la foto ${index + 1} de fondo`} title="Usar de fondo" />
        </li>)}
      </ul>
    </div>}

    {current && <>
      <div className={s.field} role="radiogroup" aria-label="Estilo del fondo de la portada">
        <span className={s.label}>Cómo se ve</span>
        <div className={s.galleryStyles}>
          {HERO_BG_MODES.map(item => <label key={item.id} className={s.galleryStyle} data-active={mode === item.id || undefined}>
            <input type="radio" name="hero-bg-mode" value={item.id} checked={mode === item.id} onChange={() => onChange('hero_bg_mode', item.id)} />
            <strong>{item.name}</strong>
            <small>{item.detail}</small>
          </label>)}
        </div>
      </div>

      {mode === 'veil' && <div className={s.field}>
        <span className={s.label}>Intensidad del velo</span>
        <div className={s.chips} role="group" aria-label="Intensidad del velo">
          {HERO_BG_VEILS.map(item => <button key={item.id} type="button" className={s.chip} aria-pressed={veil === item.id} title={item.detail} onClick={() => onChange('hero_bg_veil', item.id)}>{item.name}</button>)}
        </div>
        <span className={s.hint}>Cuanto más fuerte, más se funde con el color del diseño y mejor se lee el texto.</span>
      </div>}

      <div className={s.field}>
        <span className={s.label}>Qué parte de la foto se ve</span>
        <div className={s.chips} role="group" aria-label="Encuadre de la foto">
          {HERO_BG_POSITIONS.map(item => <button key={item.id} type="button" className={s.chip} aria-pressed={position === item.id} onClick={() => onChange('hero_bg_pos', item.id)}>{item.name}</button>)}
        </div>
        <span className={s.hint}>Si en el celular se corta una cara, probá con “Arriba”.</span>
      </div>
    </>}
  </>
}
