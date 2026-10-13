import { useId } from 'react'
import s from './invitation.module.css'

// Ilustraciones vectoriales de cada tema. Usan currentColor y variables CSS para respetar los colores elegidos.

const ICONS = {
  pin: <><path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11Z" /><circle cx="12" cy="10" r="2.4" /></>,
  clock: <><circle cx="12" cy="12" r="8.5" /><path d="M12 7.5V12l3 2" /></>,
  dress: <><path d="M9 3h6l-1 4 4 13H6l4-13-1-4Z" /><path d="M10 7h4" /></>,
  gift: <><rect x="4" y="9" width="16" height="11" rx="1" /><path d="M3 9h18M12 9v11" /><path d="M12 9c-1.5-3.5-5.5-4-5.5-1.5S10 9 12 9Zm0 0c1.5-3.5 5.5-4 5.5-1.5S14 9 12 9Z" /></>,
  rsvp: <><rect x="3.5" y="6" width="17" height="12.5" rx="1.5" /><path d="m4 7 8 6 8-6" /></>,
  camera: <><path d="M4 8h3l1.6-2.4h6.8L17 8h3v11H4Z" /><circle cx="12" cy="13" r="3.4" /></>,
  calendar: <><rect x="4" y="5.5" width="16" height="14.5" rx="1.5" /><path d="M4 10h16M8.5 3.5v4M15.5 3.5v4" /></>,
  arrow: <path d="M7 17 17 7M9 7h8v8" />,
  down: <path d="M6 9.5 12 15.5l6-6" />,
  heart: <path d="M12 19.5s-7.5-4.6-7.5-10A4.3 4.3 0 0 1 12 6.8a4.3 4.3 0 0 1 7.5 2.7c0 5.4-7.5 10-7.5 10Z" />,
  chat: <><path d="M4.5 19.5 5.8 15.6A8 8 0 1 1 8.6 18.2Z" /><path d="M9.2 9.6c.2 2.3 2.4 4.5 4.9 5l1.2-1.3-1.9-1.1-.8.6c-.9-.4-1.5-1-1.9-1.9l.6-.8L10.2 8Z" /></>,
  close: <path d="M6.5 6.5l11 11M17.5 6.5l-11 11" />,
} as const
export type IconName = keyof typeof ICONS

export function Icon({ name, size = 22 }: { name: IconName; size?: number }) {
  return <svg className={s.svgIcon} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.35" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{ICONS[name]}</svg>
}

const leaf = 'M0 0C5-7 14-7 19 0C14 7 5 7 0 0Z'

// Ramo lineal con una flor central: encabezado del tema Romántico.
function FloralSpray() {
  const leaves: [number, number, number][] = [[86, 47, 160], [64, 51, 200], [44, 47, 150], [26, 39, 205]]
  return <svg className={s.spray} viewBox="0 0 240 84" fill="none" aria-hidden="true">
    <g className={s.draw} stroke="currentColor" strokeWidth="1.1" strokeLinecap="round">
      {[1, -1].map(dir => <g key={dir} transform={dir < 0 ? 'translate(240 0) scale(-1 1)' : undefined}>
        <path pathLength={1} d="M106 46C88 54 66 56 44 48 30 43 18 36 6 26" />
        <path pathLength={1} d="M58 53C52 62 42 68 30 70" />
        {leaves.map(([x, y, r]) => <path key={x} pathLength={1} d={leaf} transform={`translate(${x} ${y}) rotate(${r})`} fill="color-mix(in srgb, currentColor 14%, transparent)" />)}
        <circle cx="6" cy="26" r="2.4" fill="currentColor" />
        <circle cx="30" cy="70" r="1.8" fill="currentColor" />
      </g>)}
      {[0, 72, 144, 216, 288].map(r => <ellipse key={r} pathLength={1} cx="120" cy="31" rx="6.5" ry="11" transform={`rotate(${r} 120 42)`} fill="color-mix(in srgb, var(--secondary) 18%, transparent)" />)}
      <circle cx="120" cy="42" r="4" fill="var(--secondary)" stroke="none" />
    </g>
  </svg>
}

function FloralCorner({ className }: { className: string }) {
  return <svg className={className} viewBox="0 0 160 160" fill="none" aria-hidden="true">
    <g stroke="currentColor" strokeWidth="1" strokeLinecap="round">
      <path d="M4 156C8 90 40 34 156 4" />
      <path d="M40 74C52 64 60 52 62 36M86 36C96 40 110 40 124 30M22 112C36 108 44 98 48 86" />
      {[[30, 100, 250], [52, 64, 230], [86, 36, 200], [118, 18, 190], [62, 36, 290], [124, 30, 160]].map(([x, y, r]) => <path key={`${x}-${y}`} d={leaf} transform={`translate(${x} ${y}) rotate(${r}) scale(1.15)`} fill="color-mix(in srgb, currentColor 16%, transparent)" />)}
      {[0, 60, 120, 180, 240, 300].map(r => <ellipse key={r} cx="24" cy="18" rx="5" ry="9" transform={`rotate(${r} 24 26)`} fill="color-mix(in srgb, var(--secondary) 22%, transparent)" />)}
      <circle cx="24" cy="26" r="3.4" fill="var(--secondary)" stroke="none" />
    </g>
  </svg>
}

// Ramas de follaje para Boho.
function Fern({ className }: { className: string }) {
  const pairs = [20, 38, 56, 74, 92, 110, 128]
  return <svg className={className} viewBox="0 0 70 170" fill="none" aria-hidden="true">
    <g stroke="currentColor" strokeWidth="1.1" strokeLinecap="round">
      <path d="M35 168C33 120 37 60 35 4" />
      {pairs.map((y, i) => { const size = 1.25 - i * .08; return <g key={y}>
        <path d={leaf} transform={`translate(35 ${y + 8}) rotate(-140) scale(${size})`} fill="color-mix(in srgb, currentColor 22%, transparent)" />
        <path d={leaf} transform={`translate(35 ${y}) rotate(-40) scale(${size})`} fill="color-mix(in srgb, currentColor 22%, transparent)" />
      </g> })}
    </g>
  </svg>
}

function Rainbow() {
  return <svg className={s.rainbow} viewBox="0 0 220 118" fill="none" aria-hidden="true">
    {[96, 76, 56, 36].map((r, i) => <path key={r} className={s.draw} pathLength={1} d={`M${110 - r} 114A${r} ${r} 0 0 1 ${110 + r} 114`} stroke={['var(--accent)', '#c9865f', 'var(--secondary)', '#d9b48a'][i]} strokeOpacity={.5 + i * .08} strokeWidth="11" strokeLinecap="round" />)}
    <circle cx="110" cy="114" r="13" fill="#d99a68" fillOpacity=".55" />
  </svg>
}

// Abanico geométrico para Art Deco.
function Sunburst() {
  const rays = Array.from({ length: 17 }, (_, i) => Math.PI + (i * Math.PI) / 16)
  return <svg className={s.sunburst} viewBox="0 0 240 124" fill="none" aria-hidden="true">
    <g className={s.draw} stroke="currentColor" strokeWidth="1">
      {rays.map((a, i) => <line key={i} pathLength={1} x1={120 + Math.cos(a) * 34} y1={120 + Math.sin(a) * 34} x2={120 + Math.cos(a) * (i % 2 ? 84 : 112)} y2={120 + Math.sin(a) * (i % 2 ? 84 : 112)} />)}
      {[34, 50, 118].map(r => <path key={r} pathLength={1} d={`M${120 - r} 120A${r} ${r} 0 0 1 ${120 + r} 120`} />)}
      <path d="M100 120A20 20 0 0 1 140 120Z" fill="currentColor" />
      <path d="M2 120H238" />
    </g>
  </svg>
}

function DecoCorner({ className }: { className: string }) {
  return <svg className={className} viewBox="0 0 100 100" fill="none" stroke="currentColor" aria-hidden="true">
    <path d="M2 98V2h96" strokeWidth="2" />
    <path d="M10 98V10h88M18 64V18h46" strokeWidth=".8" />
    <path d="m18 18 9 9M30 18v12H18" strokeWidth=".8" />
    <rect x="23" y="23" width="8" height="8" transform="rotate(45 27 27)" fill="currentColor" stroke="none" />
  </svg>
}

// Manchas de acuarela con bordes irregulares mediante un filtro de turbulencia.
function Watercolor() {
  const id = useId().replace(/:/g, '')
  return <svg className={s.watercolor} viewBox="0 0 600 600" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <defs>
      <filter id={`wc-${id}`} x="-30%" y="-30%" width="160%" height="160%">
        <feTurbulence type="fractalNoise" baseFrequency=".018" numOctaves="4" seed="7" />
        <feDisplacementMap in="SourceGraphic" scale="46" />
        <feGaussianBlur stdDeviation="5" />
      </filter>
    </defs>
    <g filter={`url(#wc-${id})`}>
      <ellipse className={s.wash} cx="90" cy="80" rx="150" ry="110" fill="var(--accent)" opacity=".2" />
      <ellipse className={s.wash} cx="540" cy="150" rx="120" ry="150" fill="#86b6d1" opacity=".22" />
      <ellipse className={s.wash} cx="130" cy="520" rx="170" ry="100" fill="#e2bf7d" opacity=".24" />
      <ellipse className={s.wash} cx="500" cy="500" rx="110" ry="90" fill="var(--secondary)" opacity=".18" />
    </g>
  </svg>
}

export function HeroDecor({ theme }: { theme: string }) {
  if (theme === 'romantico') return <><FloralCorner className={`${s.corner} ${s.cornerTl}`} /><FloralCorner className={`${s.corner} ${s.cornerBr}`} /></>
  if (theme === 'boho') return <><Fern className={`${s.fern} ${s.fernL}`} /><Fern className={`${s.fern} ${s.fernR}`} /></>
  if (theme === 'artdeco') return <>{['Tl', 'Tr', 'Bl', 'Br'].map(pos => <DecoCorner key={pos} className={`${s.corner} ${s['corner' + pos]}`} />)}</>
  if (theme === 'acuarela') return <Watercolor />
  if (theme === 'moderno') return <span className={s.grid} aria-hidden="true" />
  return null
}

export function HeroCrest({ theme, monogram }: { theme: string; monogram: string }) {
  if (theme === 'romantico') return <FloralSpray />
  if (theme === 'boho') return <Rainbow />
  if (theme === 'artdeco') return <Sunburst />
  if (theme === 'acuarela') return <span className={s.crest}>{monogram}</span>
  return null
}

export function Divider({ theme }: { theme: string }) {
  if (theme === 'moderno' || theme === 'editorial') return <span className={s.divider} aria-hidden="true" />
  const mark = theme === 'romantico'
    ? <path d="M20 8c-4-6-11-2-8 2s9 1 8-2Zm0 0c4-6 11-2 8 2s-9 1-8-2Z" fill="currentColor" stroke="none" />
    : theme === 'artdeco'
      ? <><rect x="15" y="3" width="10" height="10" transform="rotate(45 20 8)" /><rect x="18" y="6" width="4" height="4" transform="rotate(45 20 8)" fill="currentColor" /></>
      : theme === 'boho'
        ? <><path d={leaf} transform="translate(20 8) rotate(-150) scale(.75)" fill="currentColor" /><path d={leaf} transform="translate(20 8) rotate(-30) scale(.75)" fill="currentColor" /></>
        : <><circle cx="14" cy="8" r="2.4" fill="currentColor" opacity=".5" /><circle cx="20" cy="8" r="3" fill="currentColor" /><circle cx="26" cy="8" r="2.4" fill="var(--secondary)" opacity=".6" /></>
  return <svg className={s.divider} viewBox="-60 0 160 16" fill="none" stroke="currentColor" strokeWidth="1" aria-hidden="true">
    <path d="M-58 8H8M32 8h66" strokeOpacity=".55" />{mark}
  </svg>
}
