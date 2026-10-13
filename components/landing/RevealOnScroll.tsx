'use client'
import { useEffect } from 'react'

// Muestra con una transición los elementos [data-reveal] cuando entran en pantalla.
export default function RevealOnScroll() {
  useEffect(() => {
    const elements = document.querySelectorAll<HTMLElement>('[data-reveal]')
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) {
      elements.forEach(element => { element.dataset.visible = 'true' })
      return
    }
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue
        ;(entry.target as HTMLElement).dataset.visible = 'true'
        observer.unobserve(entry.target)
      }
    }, { threshold: 0.12, rootMargin: '0px 0px -40px' })
    elements.forEach(element => observer.observe(element))
    return () => observer.disconnect()
  }, [])
  return null
}
