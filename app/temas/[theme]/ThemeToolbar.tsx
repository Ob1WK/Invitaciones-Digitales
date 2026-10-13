'use client'
import { useTransition } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { OPENINGS, THEMES } from '@/lib/catalog'
import s from './toolbar.module.css'

export default function ThemeToolbar({ theme, opening, occasion, back, cta }: { theme: string; opening: string; occasion: string; back: { href: string; label: string }; cta: { href: string; label: string; short: string } }) {
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  const go = (nextTheme: string, nextOpening: string) => startTransition(() => router.replace(`/temas/${nextTheme}?apertura=${nextOpening}&ocasion=${occasion}`, { scroll: true }))

  return (
    <div className={s.bar} data-pending={pending || undefined} role="region" aria-label="Opciones del ejemplo">
      <Link href={back.href} className={s.back}><span aria-hidden="true">←</span><span className={s.hideSm}>{back.label}</span></Link>
      <label className={s.field}>
        <span className="sr-only">Diseño</span>
        <select value={theme} onChange={e => go(e.target.value, opening)} aria-label="Diseño">
          {THEMES.map(t => <option key={t.id} value={t.id}>{t.symbol} {t.name}</option>)}
        </select>
      </label>
      <label className={s.field}>
        <span className="sr-only">Apertura</span>
        <select value={opening} onChange={e => go(theme, e.target.value)} aria-label="Apertura">
          {OPENINGS.map(o => <option key={o.id} value={o.id}>{o.name}</option>)}
        </select>
      </label>
      <Link href={cta.href} className={s.cta}><span className={s.hideSm}>{cta.label}</span><span className={s.showSm}>{cta.short}</span></Link>
    </div>
  )
}
