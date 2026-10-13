'use client'
import { useEffect, useState } from 'react'
import s from './panel.module.css'

const UNITS = [['días', 86400], ['horas', 3600], ['min', 60], ['seg', 1]] as const

export default function Countdown({ target }: { target: number }) {
  const [now, setNow] = useState<number | null>(null)
  useEffect(() => {
    const tick = () => setNow(Date.now())
    tick()
    const timer = setInterval(tick, 1000)
    return () => clearInterval(timer)
  }, [])
  const total = now === null ? 0 : Math.max(0, Math.floor((target - now) / 1000))
  const parts = UNITS.map(([label, size], index) => ({ label, value: Math.floor((index ? total % UNITS[index - 1][1] : total) / size) }))
  if (now !== null && total === 0) return <p className={s.badge} data-tone="green">¡Llegó el gran día!</p>
  return (
    <div className={s.countdown} role="timer" aria-live="off">
      {parts.map(({ label, value }) => <span key={label}><b>{now === null ? '–' : String(value).padStart(2, '0')}</b><small>{label}</small></span>)}
    </div>
  )
}
