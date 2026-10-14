'use client'
import { useEffect } from 'react'
import { ORIGIN_MAX_AGE_DAYS, ORIGIN_STORAGE_KEY, type SignupOrigin } from '@/lib/origin'

// Guarda en el navegador de dónde llegó la visita (utm_* o sitio externo) para asociarlo a la cuenta si después se registra.
// Una campaña nueva reemplaza a la anterior; sin campaña, solo se guarda la primera visita.
export default function OriginCapture() {
  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search)
      const landing = window.location.pathname
      let saved: SignupOrigin | null = null
      try { saved = JSON.parse(localStorage.getItem(ORIGIN_STORAGE_KEY) || 'null') } catch {}
      const fresh = saved?.at && Date.now() - saved.at < ORIGIN_MAX_AGE_DAYS * 864e5

      let next: SignupOrigin | null = null
      if (params.get('utm_source')) {
        next = { source: params.get('utm_source') ?? undefined, medium: params.get('utm_medium') ?? undefined, campaign: params.get('utm_campaign') ?? undefined, landing }
      } else if (!fresh) {
        let referrer: string | undefined
        try {
          const host = document.referrer ? new URL(document.referrer).hostname : ''
          if (host && host !== window.location.hostname) referrer = host
        } catch {}
        next = { referrer, landing }
      }
      if (next) localStorage.setItem(ORIGIN_STORAGE_KEY, JSON.stringify({ ...next, at: Date.now() }))
    } catch { /* sin almacenamiento disponible: el registro funciona igual */ }
  }, [])
  return null
}

export function readOrigin(): SignupOrigin | null {
  try {
    const saved = JSON.parse(localStorage.getItem(ORIGIN_STORAGE_KEY) || 'null') as SignupOrigin | null
    return saved?.at && Date.now() - saved.at < ORIGIN_MAX_AGE_DAYS * 864e5 ? saved : null
  } catch { return null }
}
