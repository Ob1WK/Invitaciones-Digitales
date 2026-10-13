'use client'
import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'

const LINKS = [['#plantillas', 'Diseños'], ['#experiencia', 'Experiencia'], ['#planes', 'Planes'], ['#como-funciona', 'Cómo funciona'], ['#preguntas', 'Preguntas']] as const

export default function LandingNav() {
  const [menuOpen, setMenuOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const navRef = useRef<HTMLElement>(null)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 28)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    if (!menuOpen) return
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setMenuOpen(false) }
    const onClick = (e: MouseEvent) => { if (!navRef.current?.contains(e.target as Node)) setMenuOpen(false) }
    document.addEventListener('keydown', onKey)
    document.addEventListener('click', onClick)
    return () => { document.removeEventListener('keydown', onKey); document.removeEventListener('click', onClick) }
  }, [menuOpen])

  const close = () => setMenuOpen(false)

  return (
    <nav ref={navRef} className={`nav${scrolled || menuOpen ? ' scrolled' : ''}`} aria-label="Navegación principal">
      <div className="nav-inner">
        <a href="#inicio" className="brand" onClick={close} aria-label="Invitaciones Digitales, inicio">
          <span className="brand-mark" aria-hidden="true">✦</span>
          <span><strong>INVITACIONES</strong><small>DIGITALES</small></span>
        </a>
        <ul id="landing-menu" className={`nav-links${menuOpen ? ' nav-links--open' : ''}`}>
          {LINKS.map(([href, label]) => <li key={href}><a href={href} onClick={close}>{label}</a></li>)}
          <li className="nav-menu-cta"><Link href="/registro" className="btn-primary" onClick={close}>Crear mi invitación <span>→</span></Link></li>
        </ul>
        <div className="nav-actions">
          <Link href="/login" className="btn-nav-login">Ingresar</Link>
          <Link href="/registro" className="btn-nav-cta">Crear invitación</Link>
          <button
            type="button"
            className={`hamburger${menuOpen ? ' hamburger--open' : ''}`}
            onClick={() => setMenuOpen(value => !value)}
            aria-label={menuOpen ? 'Cerrar menú' : 'Abrir menú'}
            aria-expanded={menuOpen}
            aria-controls="landing-menu"
          >
            <span /><span /><span />
          </button>
        </div>
      </div>
    </nav>
  )
}
