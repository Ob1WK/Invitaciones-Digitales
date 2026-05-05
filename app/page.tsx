'use client'

import { useEffect } from 'react'
import Link from 'next/link'

export default function LandingPage() {
  useEffect(() => {
    // Nav scroll
    const nav = document.getElementById('nav')
    const handleScroll = () => {
      if (nav) nav.classList.toggle('scrolled', window.scrollY > 40)
    }
    window.addEventListener('scroll', handleScroll)

    // Fade-up animation
    const fadeEls = document.querySelectorAll(
      '.service-card, .section-eyebrow, .lista-left, .lista-right, .cta-inner, .banner-feat, .demo-title, .demo-desc'
    )
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((e, i) => {
        if (e.isIntersecting) {
          setTimeout(() => e.target.classList.add('visible'), i * 80)
          observer.unobserve(e.target)
        }
      })
    }, { threshold: 0.12 })

    fadeEls.forEach(el => {
      el.classList.add('fade-up')
      observer.observe(el)
    })

    return () => {
      window.removeEventListener('scroll', handleScroll)
      observer.disconnect()
    }
  }, [])

  return (
    <main>
      {/* NAV */}
      <nav className="nav" id="nav">
        <div className="nav-inner">
          <div className="nav-logo">
            <span className="nav-logo-top">INVITACIONES</span>
            <span className="nav-logo-bottom">DIGITALES</span>
          </div>
          <ul className="nav-links">
            <li><a href="#inicio">Inicio</a></li>
            <li><a href="#servicios">Servicios</a></li>
            <li><a href="#demo">Demo</a></li>
            <li><a href="#contacto">Contacto</a></li>
          </ul>
          <div className="nav-cta-wrap" style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
            <Link href="/login" className="btn-nav-login" style={{ fontSize: '0.8rem', color: '#6b5040' }}>Login</Link>
            <a href="#contacto" className="btn-nav-cta">Pedí la tuya</a>
          </div>
        </div>
      </nav>

      {/* HERO */}
      <section className="hero" id="inicio">
        <div className="hero-left">
          <div className="hero-logo-big">
            <div className="hero-floral">❧</div>
            <h1 className="hero-title-main">INVITACIONES</h1>
            <h2 className="hero-title-sub">DIGITALES</h2>
            <div className="hero-ornament">♡</div>
          </div>
          <p className="hero-tagline">DISEÑOS QUE ANUNCIAN MOMENTOS<br/>INOLVIDABLES</p>
          <p className="hero-desc">Invitaciones digitales personalizadas para bodas, cumpleaños, fiestas y más. Elegancia, estilo y emoción en cada detalle.</p>
          <div className="hero-buttons" style={{ display: 'flex', gap: '16px' }}>
            <a href="#contacto" className="btn-primary">Pedí la tuya ♡</a>
            <Link href="/login" className="btn-secondary">Panel Cliente</Link>
          </div>
        </div>
        <div className="hero-right">
          <div className="hero-phones">
            <div className="phone-card phone-card--wedding">
              <div className="phone-card-inner">
                <div className="pc-floral-top">🌸</div>
                <p className="pc-label">NOS CASAMOS</p>
                <p className="pc-names-script">Camila<br/><span className="pc-amp">&amp;</span><br/>Martín</p>
                <p className="pc-date">20 · 09 · 2025</p>
                <div className="pc-btn">CONFIRMAR ASISTENCIA</div>
                <div className="pc-heart">♡</div>
              </div>
            </div>
            <div className="phone-card phone-card--birthday">
              <div className="phone-card-inner phone-card-inner--dark">
                <div className="pc-balloons">🎈</div>
                <p className="pc-big-num">30</p>
                <p className="pc-anos">AÑOS</p>
                <p className="pc-vamos-script">Vamos a<br/>festejar!</p>
                <p className="pc-date-dark">15 · 06 · 2024</p>
                <div className="pc-btn-dark">CONFIRMAR</div>
                <div className="pc-heart">♡</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SERVICIOS */}
      <section className="section services-section" id="servicios">
        <div className="section-inner">
          <p className="section-eyebrow">NUESTROS SERVICIOS</p>
          <div className="eyebrow-ornament">♡</div>
          <div className="services-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '20px' }}>
            <div className="service-card">
              <h3>BODAS</h3>
              <p>Invitaciones elegantes y personalizadas para tu gran día.</p>
            </div>
            <div className="service-card">
              <h3>CUMPLEAÑOS</h3>
              <p>Diseños únicos para celebrar momentos especiales.</p>
            </div>
            <div className="service-card">
              <h3>FIESTAS</h3>
              <p>Eventos corporativos, bautismos y más.</p>
            </div>
            <div className="service-card">
              <h3>LISTAS DE REGALOS</h3>
              <p>Gestión simple y elegante para tus invitados.</p>
            </div>
          </div>
        </div>
      </section>

      {/* DEMO */}
      <section className="section demo-section" id="demo">
        <div className="section-inner">
          <p className="section-eyebrow">EJEMPLO REAL</p>
          <div className="eyebrow-ornament">♡</div>
          <h2 className="demo-title">Así se ve una invitación<br/><em>hecha por nosotros</em></h2>
          <div className="demo-wrapper">
            <div className="demo-browser">
              <div className="demo-browser-bar">
                <span className="demo-dot demo-dot--r"></span>
                <span className="demo-dot demo-dot--y"></span>
                <span className="demo-dot demo-dot--g"></span>
                <span className="demo-url-bar">invitacionesdigitales.com/naza-gaby</span>
              </div>
              <div className="demo-frame-wrap">
                <iframe
                  src="/invitaciones/naza-gaby/index.html"
                  title="Demo invitación"
                  style={{ width: '100%', height: '100%', border: 'none' }}
                  loading="lazy"
                  sandbox="allow-scripts allow-same-origin"
                ></iframe>
              </div>
            </div>
            <div className="demo-info">
              <div className="demo-badge">Invitación real ✓</div>
              <h3 className="demo-info-title">Naza &amp; Gaby</h3>
              <p className="demo-info-date">7 de Noviembre</p>
              <ul className="demo-features">
                <li>♡ &nbsp; Sobre animado interactivo</li>
                <li>♡ &nbsp; Cuenta regresiva en vivo</li>
                <li>♡ &nbsp; Mapa y cronograma</li>
                <li>♡ &nbsp; Confirmación de asistencia</li>
                <li>♡ &nbsp; Lista de regalos integrada</li>
              </ul>
              <a href="/inv/naza-gaby" target="_blank" className="btn-ghost-gold">
                Ver pantalla completa ↗
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* CTA FINAL */}
      <section className="section cta-section" id="contacto">
        <div className="cta-inner">
          <div className="cta-floral">❧</div>
          <p className="cta-eyebrow">¿LISTA PARA EMPEZAR?</p>
          <h2 className="cta-title">Tu invitación perfecta<br/><em>está a un mensaje de distancia</em></h2>
          <div className="cta-buttons">
            <a href="https://wa.me/5491100000000" className="btn-primary btn-lg">Quiero mi invitación</a>
            <a href="https://wa.me/5491100000000" className="btn-secondary btn-lg">Quiero mi lista de regalos</a>
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="footer">
        <div className="footer-inner">
          <p className="footer-copy">Hecho con ♡ para momentos únicos</p>
          <p className="footer-rights">© Invitaciones Digitales</p>
        </div>
      </footer>
    </main>
  )
}
