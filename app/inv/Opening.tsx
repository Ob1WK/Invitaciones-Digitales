import type { CSSProperties, ReactNode } from 'react'
import o from './opening.module.css'

// Duración total de cada apertura y momento (fracción) en que la portada empieza a verse debajo.
// La invitación se monta al empezar la animación y la escena se retira al terminar.
export const OPENING_TIMING: Record<string, { ms: number; reveal: number }> = {
  envelope: { ms: 3600, reveal: .78 }, curtain: { ms: 2000, reveal: .12 }, doors: { ms: 2200, reveal: .6 },
  stars: { ms: 2100, reveal: .55 }, petals: { ms: 2000, reveal: .55 }, polaroid: { ms: 2300, reveal: .62 },
}

// Posiciones pseudoaleatorias fijas: el servidor y el navegador dibujan exactamente lo mismo.
export function scatter(count: number, seed: number) {
  let value = seed
  const next = () => (value = (value * 16807) % 2147483647) / 2147483647
  return Array.from({ length: count }, () => [next(), next(), next(), next()] as const)
}
const STARS = scatter(70, 11)
const PETALS = scatter(26, 5)

type Props = {
  style: string; names: string[]; monogram: string; headline: string; date: string; photo: string
  leaving: boolean; onOpen: () => void; eventName: string; guestName?: string
}

function Names({ names }: { names: string[] }) {
  return <strong className={o.names} data-fit>{names.length === 2 ? <>{names[0]}<em> & </em>{names[1]}</> : names[0]}</strong>
}

export default function Opening({ style, names, monogram, headline, date, photo, leaving, onOpen, eventName, guestName }: Props) {
  const label = 'Abrir la invitación de ' + eventName
  const hint = (text: string) => <small className={o.hint}>{leaving ? 'Abriendo…' : text}</small>
  let scene: ReactNode

  if (style === 'envelope') scene = <>
    <p className={o.kicker}>{guestName ? `Una invitación para ${guestName}` : 'Una invitación para vos'}</p>
    <button type="button" className={o.envelope} onClick={onOpen} disabled={leaving} aria-label={label}>
      <span className={o.envInside} />
      <span className={o.letter} data-fit-box=".6"><small>{headline}</small><Names names={names} /><span>{date}</span></span>
      <span className={o.envFront} />
      <span className={o.envFlap} />
      <span className={o.seal}><span>{monogram}</span></span>
    </button>
    {hint('Tocá el sello para abrir')}
  </>

  else if (style === 'curtain') scene = <>
    <span className={o.spot} />
    <button type="button" className={o.marquee} onClick={onOpen} disabled={leaving} aria-label={label}>
      <small>{headline}</small><Names names={names} /><span className={o.rule} /><span>{date}</span>{hint('Tocá para abrir el telón')}
    </button>
    <span className={`${o.drape} ${o.drapeL}`} /><span className={`${o.drape} ${o.drapeR}`} />
    <span className={o.valance} />
  </>

  else if (style === 'doors') scene = <>
    <span className={o.doorway}>
      <span className={o.glow} />
      <span className={`${o.door} ${o.doorL}`}><i /><i /><b /></span>
      <span className={`${o.door} ${o.doorR}`}><i /><i /><b /></span>
    </span>
    <button type="button" className={o.crest} onClick={onOpen} disabled={leaving} aria-label={label}>
      <span className={o.crestMark}>{monogram}</span><Names names={names} />{hint('Tocá para pasar')}
    </button>
  </>

  else if (style === 'stars') scene = <>
    <span className={o.starfield}>{STARS.map(([x, y, size, delay], i) => <i key={i} style={{ left: `${x * 100}%`, top: `${y * 100}%`, '--s': `${1 + size * 2.4}px`, '--d': `${delay * -4}s` } as CSSProperties} />)}</span>
    <span className={o.moon} />
    <span className={o.shooting} /><span className={o.shooting} />
    <button type="button" className={o.orb} data-fit-box=".82" onClick={onOpen} disabled={leaving} aria-label={label}>
      <span className={o.ring} /><span className={o.orbMark}>{monogram}</span><Names names={names} /><span>{date}</span>{hint('Tocá para abrir')}
    </button>
    <span className={o.flash} />
  </>

  else if (style === 'petals') scene = <>
    <span className={o.bloom}>{Array.from({ length: 10 }, (_, i) => <i key={i} style={{ '--k': i } as CSSProperties} />)}</span>
    <span className={o.rain}>{PETALS.map(([x, y, turn, delay], i) => <i key={i} style={{ left: `${x * 100}%`, '--a': `${Math.round(x * 360 + y * 360)}deg`, '--r': `${Math.round(turn * 540)}deg`, '--d': `${delay * -9}s`, '--t': `${7 + y * 5}s` } as CSSProperties} />)}</span>
    <button type="button" className={o.bud} data-fit-box=".82" onClick={onOpen} disabled={leaving} aria-label={label}>
      <span className={o.orbMark}>{monogram}</span><Names names={names} /><span>{date}</span>{hint('Tocá para abrir')}
    </button>
    <span className={o.flash} />
  </>

  else scene = <>
    <p className={o.kicker}>Un momento para recordar</p>
    <button type="button" className={o.polaroid} onClick={onOpen} disabled={leaving} aria-label={label}>
      <span className={o.photo} data-empty={!photo || undefined} style={photo ? { backgroundImage: `url("${photo.replace(/"/g, '%22')}")` } : undefined}>
        {!photo && <span className={o.photoMark}>{monogram}</span>}
        <span className={o.develop} />
      </span>
      <span className={o.caption}><Names names={names} /><span>{date}</span></span>
    </button>
    {hint('Tocá para revelar la foto')}
    <span className={o.camFlash} />
  </>

  return <section className={o.stage} data-opening={style} data-leaving={leaving || undefined} style={{ '--open-ms': `${OPENING_TIMING[style]?.ms ?? 0}ms` } as CSSProperties} aria-label="Apertura de la invitación">{scene}</section>
}
