'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'

const TEMPLATES = [
  {
    id: 'romantico',
    label: 'Romántico',
    bg: '#fdfaf5', accent: '#c49a8a', text: '#2a1f18',
    preview: { names: 'Sofía & Juan', date: '14 · 02 · 2026', emoji: '🌸' },
  },
  {
    id: 'moderno',
    label: 'Moderno',
    bg: '#111118', accent: '#c9a876', text: '#ffffff',
    preview: { names: 'Vale & Nico', date: '21 · 06 · 2026', emoji: '◆' },
  },
  {
    id: 'boho',
    label: 'Boho',
    bg: '#f4ede1', accent: '#7a8c5e', text: '#3a2e22',
    preview: { names: 'Lu & Maxi', date: '05 · 10 · 2026', emoji: '🌿' },
  },
  {
    id: 'artdeco',
    label: 'Art Deco',
    bg: '#0d0d0d', accent: '#d4af37', text: '#f5f0e8',
    preview: { names: 'Caro & Tomás', date: '12 · 04 · 2026', emoji: '✦' },
  },
  {
    id: 'editorial',
    label: 'Editorial',
    bg: '#ffffff', accent: '#1a1a1a', text: '#1a1a1a',
    preview: { names: 'Pau & Fer', date: '30 · 08 · 2026', emoji: '❖' },
  },
  {
    id: 'acuarela',
    label: 'Acuarela',
    bg: '#fef6f8', accent: '#c47a9a', text: '#2a1820',
    preview: { names: 'Ceci & Andrés', date: '17 · 01 · 2026', emoji: '✿' },
  },
]

export default function LandingPage() {
  const [menuOpen, setMenuOpen] = useState(false)

  useEffect(() => {
    const nav = document.getElementById('nav')
    const handleScroll = () => nav?.classList.toggle('scrolled', window.scrollY > 40)
    window.addEventListener('scroll', handleScroll)

    const observer = new IntersectionObserver((entries) => {
      entries.forEach((e, i) => {
        if (e.isIntersecting) {
          setTimeout(() => e.target.classList.add('visible'), i * 90)
          observer.unobserve(e.target)
        }
      })
    }, { threshold: 0.1 })

    document.querySelectorAll('.fade-up').forEach(el => observer.observe(el))

    return () => {
      window.removeEventListener('scroll', handleScroll)
      observer.disconnect()
    }
  }, [])

  return (
    <main>
      {/* ── NAV ── */}
      <nav className="nav" id="nav">
        <div className="nav-inner">
          <div className="nav-logo">
            <span className="nav-logo-symbol">✦</span>
            <div>
              <span className="nav-logo-top">INVITACIONES</span>
              <span className="nav-logo-bottom">DIGITALES</span>
            </div>
          </div>
          <ul className={`nav-links${menuOpen ? ' nav-links--open' : ''}`}>
            <li><a href="#inicio" onClick={() => setMenuOpen(false)}>Inicio</a></li>
            <li><a href="#plantillas" onClick={() => setMenuOpen(false)}>Plantillas</a></li>
            <li><a href="#como-funciona" onClick={() => setMenuOpen(false)}>Cómo funciona</a></li>
            <li><a href="#demo" onClick={() => setMenuOpen(false)}>Demo</a></li>
            <li><a href="#contacto" onClick={() => setMenuOpen(false)}>Contacto</a></li>
          </ul>
          <div className="nav-actions">
            <Link href="/login" className="btn-nav-login">Acceder</Link>
            <a href="#contacto" className="btn-nav-cta">Pedí la tuya</a>
            <button
              className={`hamburger${menuOpen ? ' hamburger--open' : ''}`}
              onClick={() => setMenuOpen(v => !v)}
              aria-label="Menú"
            >
              <span /><span /><span />
            </button>
          </div>
        </div>
      </nav>

      {/* ── HERO ── */}
      <section className="hero" id="inicio">
        <div className="hero-bg-deco" aria-hidden />
        <div className="hero-content">
          <div className="hero-eyebrow">✦ Invitaciones Digitales Personalizadas ✦</div>
          <h1 className="hero-title">
            Cada momento<br />
            <em>merece ser anunciado</em><br />
            con elegancia
          </h1>
          <p className="hero-desc">
            Diseños exclusivos para bodas, cumpleaños y eventos.<br className="hero-br" />
            Tus invitados lo van a recordar.
          </p>
          <div className="hero-buttons">
            <a href="#contacto" className="btn-primary btn-lg">Pedí la tuya ♡</a>
            <a href="#plantillas" className="btn-ghost-dark btn-lg">Ver diseños</a>
          </div>
          <div className="hero-trust">
            <span>✓ Lista de regalos integrada</span>
            <span>✓ Confirmación de asistencia</span>
            <span>✓ Personalización total</span>
          </div>
        </div>
        <div className="hero-visual">
          <div className="hero-cards">
            <div className="hcard hcard--1">
              <div className="hcard-inner">
                <div className="hcard-deco">🌸</div>
                <p className="hcard-label">NOS CASAMOS</p>
                <p className="hcard-names">Naza<br/><span>&</span><br/>Gaby</p>
                <p className="hcard-date">14 · 02 · 2026</p>
                <div className="hcard-btn">CONFIRMAR ASISTENCIA</div>
              </div>
            </div>
            <div className="hcard hcard--2">
              <div className="hcard-inner hcard-inner--dark">
                <p className="hcard-num">30</p>
                <p className="hcard-anos">AÑOS</p>
                <p className="hcard-festejo">¡A festejar!</p>
                <p className="hcard-date hcard-date--light">15 · 06 · 2026</p>
                <div className="hcard-btn hcard-btn--dark">CONFIRMAR</div>
              </div>
            </div>
            <div className="hcard hcard--3">
              <div className="hcard-inner hcard-inner--boho">
                <div className="hcard-deco">🌿</div>
                <p className="hcard-label hcard-label--sage">TE INVITAMOS</p>
                <p className="hcard-names hcard-names--earth">Lu<br/><span>&</span><br/>Maxi</p>
                <p className="hcard-date hcard-date--earth">05 · 10 · 2026</p>
              </div>
            </div>
          </div>
          <div className="hero-scroll-hint">Desplazá para explorar ↓</div>
        </div>
      </section>

      {/* ── PLANTILLAS ── */}
      <section className="section templates-section" id="plantillas">
        <div className="section-inner">
          <p className="section-eyebrow fade-up">DISEÑOS EXCLUSIVOS</p>
          <div className="eyebrow-ornament fade-up">♡</div>
          <h2 className="section-title fade-up">6 estilos, cada uno<br/><em>único e inconfundible</em></h2>
          <p className="section-desc fade-up">
            Elegís el diseño que más te representa, los colores, y nosotros personalizamos<br className="hero-br"/>
            cada detalle con tu historia.
          </p>
          <div className="templates-grid">
            {TEMPLATES.map((t, i) => (
              <div key={t.id} className="tpl-card fade-up" style={{ '--tpl-bg': t.bg, '--tpl-accent': t.accent, '--tpl-text': t.text } as React.CSSProperties}>
                <div className="tpl-preview">
                  <div className="tpl-lines">
                    <div className="tpl-line tpl-line--thin" />
                    <div className="tpl-line tpl-line--thick" />
                    <div className="tpl-line tpl-line--thin" />
                  </div>
                  <div className="tpl-emoji">{t.preview.emoji}</div>
                  <p className="tpl-names">{t.preview.names}</p>
                  <p className="tpl-date">{t.preview.date}</p>
                  <div className="tpl-pill">Confirmar asistencia</div>
                </div>
                <div className="tpl-footer">
                  <span className="tpl-num">0{i + 1}</span>
                  <span className="tpl-label">{t.label}</span>
                </div>
              </div>
            ))}
          </div>
          <div style={{ textAlign: 'center', marginTop: '48px' }}>
            <Link href="/login" className="btn-primary">Empezar a elegir ✦</Link>
          </div>
        </div>
      </section>

      {/* ── CÓMO FUNCIONA ── */}
      <section className="section steps-section" id="como-funciona">
        <div className="section-inner">
          <p className="section-eyebrow fade-up">EL PROCESO</p>
          <div className="eyebrow-ornament fade-up">♡</div>
          <h2 className="section-title fade-up">Tres pasos y tu<br/><em>invitación está lista</em></h2>
          <div className="steps-grid">
            <div className="step fade-up">
              <div className="step-number">01</div>
              <div className="step-connector" aria-hidden />
              <h3 className="step-title">Elegís tu estilo</h3>
              <p className="step-desc">Entrás al panel, ves los 6 diseños en pantalla completa y elegís el que más te gusta. También elegís tus colores.</p>
            </div>
            <div className="step fade-up">
              <div className="step-number">02</div>
              <div className="step-connector" aria-hidden />
              <h3 className="step-title">Nosotros personalizamos</h3>
              <p className="step-desc">Con tus datos (nombres, fecha, lugar, colores) armamos la invitación. La lista de regalos se actualiza sola en tiempo real.</p>
            </div>
            <div className="step fade-up">
              <div className="step-number">03</div>
              <h3 className="step-title">Compartís el link</h3>
              <p className="step-desc">Enviás el link por WhatsApp, Instagram o donde quieras. Tus invitados confirman asistencia y vos lo ves en tu panel.</p>
            </div>
          </div>
        </div>
      </section>

      {/* ── DEMO ── */}
      <section className="section demo-section" id="demo">
        <div className="section-inner">
          <p className="section-eyebrow fade-up">EJEMPLO REAL</p>
          <div className="eyebrow-ornament fade-up">♡</div>
          <h2 className="section-title fade-up">Así se ve una invitación<br/><em>hecha por nosotros</em></h2>
          <div className="demo-wrapper">
            <div className="demo-browser fade-up">
              <div className="demo-browser-bar">
                <span className="demo-dot demo-dot--r" />
                <span className="demo-dot demo-dot--y" />
                <span className="demo-dot demo-dot--g" />
                <span className="demo-url-bar">invitacionesdigitales.com/naza-gaby</span>
              </div>
              <div className="demo-frame-wrap">
                <iframe
                  src="/invitaciones/naza-gaby/index.html"
                  title="Demo invitación Naza & Gaby"
                  style={{ width: '100%', height: '100%', border: 'none' }}
                  loading="lazy"
                  sandbox="allow-scripts allow-same-origin"
                />
              </div>
            </div>
            <div className="demo-info fade-up">
              <span className="demo-badge">Invitación real ✓</span>
              <h3 className="demo-info-title">Naza &amp; Gaby</h3>
              <p className="demo-info-date">7 DE NOVIEMBRE</p>
              <ul className="demo-features">
                <li>♡ &nbsp;Sobre animado interactivo</li>
                <li>♡ &nbsp;Cuenta regresiva en vivo</li>
                <li>♡ &nbsp;Mapa y cronograma</li>
                <li>♡ &nbsp;Confirmación de asistencia</li>
                <li>♡ &nbsp;Lista de regalos integrada</li>
              </ul>
              <a href="/inv/naza-gaby" target="_blank" rel="noreferrer" className="btn-ghost-gold">
                Ver pantalla completa ↗
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* ── CTA FINAL ── */}
      <section className="cta-section" id="contacto">
        <div className="cta-bg-deco" aria-hidden />
        <div className="cta-inner">
          <div className="cta-ornament">❧</div>
          <p className="cta-eyebrow">¿LISTA PARA EMPEZAR?</p>
          <h2 className="cta-title">
            Tu invitación perfecta<br/>
            <em>está a un mensaje de distancia</em>
          </h2>
          <p className="cta-desc">
            Escribinos por WhatsApp y en menos de 48hs<br className="hero-br"/>
            tenés tu invitación personalizada lista para compartir.
          </p>
          <div className="cta-buttons">
            <a href="https://wa.me/5491100000000?text=Hola!%20Quiero%20una%20invitaci%C3%B3n%20digital" className="btn-primary btn-lg btn-whatsapp">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/></svg>
              Quiero mi invitación
            </a>
            <Link href="/login" className="btn-ghost-gold btn-lg">Panel cliente</Link>
          </div>
        </div>
      </section>

      {/* ── FOOTER ── */}
      <footer className="footer">
        <div className="footer-inner">
          <div className="footer-logo">
            <span className="footer-logo-symbol">✦</span>
            <div>
              <span className="footer-logo-top">INVITACIONES</span>
              <span className="footer-logo-bottom">DIGITALES</span>
            </div>
          </div>
          <div className="footer-links">
            <a href="#plantillas">Plantillas</a>
            <a href="#como-funciona">Cómo funciona</a>
            <a href="#demo">Demo</a>
            <a href="#contacto">Contacto</a>
            <Link href="/login">Panel cliente</Link>
          </div>
          <p className="footer-copy">Hecho con ♡ para momentos únicos · © {new Date().getFullYear()} Invitaciones Digitales</p>
        </div>
      </footer>
    </main>
  )
}
