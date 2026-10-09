'use client'

import { useEffect, useState, type CSSProperties } from 'react'
import Link from 'next/link'
import { THEMES } from '@/lib/catalog'

const PLANS = [
  {
    name: 'Esencial',
    eyebrow: 'Para compartir fácil',
    description: 'Tu invitación completa con confirmación directa por WhatsApp.',
    features: ['Diseño y apertura a elección', 'Editor de contenido', 'Confirmación por WhatsApp'],
  },
  {
    name: 'Organizada',
    eyebrow: 'La favorita',
    description: 'Recibí y ordená las respuestas de tus invitados desde el panel.',
    features: ['Todo lo del plan Esencial', 'Confirmaciones en el panel', 'Gestión de invitados'],
    featured: true,
  },
  {
    name: 'Completa',
    eyebrow: 'Toda la experiencia',
    description: 'Sumá una lista de regalos reservable a la experiencia de tu evento.',
    features: ['Todo lo del plan Organizada', 'Lista de regalos', 'Reservas en tiempo real'],
  },
]

const STEPS = [
  ['01', 'Elegís tu experiencia', 'Creás tu cuenta y combinás plan, estilo y apertura. Podés probar cada opción antes de decidir.'],
  ['02', 'Confirmamos tu pago', 'Transferís y avisás desde el panel. Cuando verificamos el pago, habilitamos tu invitación.'],
  ['03', 'Editás y compartís', 'Personalizás cada detalle, publicás tu enlace y seguís las respuestas sin depender de nadie.'],
]

const METRICS = [
  ['06', 'estilos con identidad'],
  ['05', 'aperturas animadas'],
  ['100%', 'editable por vos'],
  ['24/7', 'tu invitación online'],
]

export default function LandingPage() {
  const [menuOpen, setMenuOpen] = useState(false)

  useEffect(() => {
    const nav = document.getElementById('nav')
    const handleScroll = () => nav?.classList.toggle('scrolled', window.scrollY > 28)
    handleScroll()
    window.addEventListener('scroll', handleScroll, { passive: true })

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const elements = document.querySelectorAll<HTMLElement>('[data-reveal]')
    if (reducedMotion || !('IntersectionObserver' in window)) {
      elements.forEach(element => { element.dataset.visible = 'true' })
      return () => window.removeEventListener('scroll', handleScroll)
    }

    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return
        ;(entry.target as HTMLElement).dataset.visible = 'true'
        observer.unobserve(entry.target)
      })
    }, { threshold: 0.12, rootMargin: '0px 0px -40px' })
    elements.forEach(element => observer.observe(element))

    return () => {
      window.removeEventListener('scroll', handleScroll)
      observer.disconnect()
    }
  }, [])

  const closeMenu = () => setMenuOpen(false)

  return (
    <main className="landing">
      <nav className="nav" id="nav" aria-label="Navegación principal">
        <div className="nav-inner">
          <Link href="#inicio" className="brand" onClick={closeMenu} aria-label="Invitaciones Digitales, inicio">
            <span className="brand-mark" aria-hidden="true">✦</span>
            <span><strong>INVITACIONES</strong><small>DIGITALES</small></span>
          </Link>
          <ul className={`nav-links${menuOpen ? ' nav-links--open' : ''}`}>
            <li><a href="#plantillas" onClick={closeMenu}>Diseños</a></li>
            <li><a href="#experiencia" onClick={closeMenu}>Experiencia</a></li>
            <li><a href="#planes" onClick={closeMenu}>Planes</a></li>
            <li><a href="#como-funciona" onClick={closeMenu}>Cómo funciona</a></li>
          </ul>
          <div className="nav-actions">
            <Link href="/login" className="btn-nav-login">Ingresar</Link>
            <Link href="/registro" className="btn-nav-cta">Crear invitación</Link>
            <button
              className={`hamburger${menuOpen ? ' hamburger--open' : ''}`}
              onClick={() => setMenuOpen(value => !value)}
              aria-label={menuOpen ? 'Cerrar menú' : 'Abrir menú'}
              aria-expanded={menuOpen}
            >
              <span /><span /><span />
            </button>
          </div>
        </div>
      </nav>

      <section className="hero" id="inicio">
        <div className="hero-aura" aria-hidden="true" />
        <div className="hero-content">
          <p className="hero-eyebrow"><span>✦</span> Tu evento empieza acá</p>
          <h1 className="hero-title">
            Una invitación que se siente <em>tan única como tu historia.</em>
          </h1>
          <p className="hero-desc">
            Diseñá, personalizá y compartí una experiencia digital inolvidable. Confirmaciones, regalos y cada detalle de tu evento, en un solo lugar.
          </p>
          <div className="hero-buttons">
            <Link href="/registro" className="btn-primary btn-lg">Crear mi invitación <span>→</span></Link>
            <a href="#plantillas" className="btn-ghost-dark btn-lg">Explorar diseños</a>
          </div>
          <div className="hero-proof" aria-label="Beneficios principales">
            <span><b>✓</b> Sin conocimientos técnicos</span>
            <span><b>✓</b> Lista para compartir</span>
            <span><b>✓</b> Pago único</span>
          </div>
        </div>

        <div className="hero-visual" aria-label="Ejemplos de invitaciones digitales">
          <div className="hero-orbit hero-orbit--one" aria-hidden="true" />
          <div className="hero-orbit hero-orbit--two" aria-hidden="true" />
          <div className="hero-card hero-card--back" aria-hidden="true">
            <span className="hero-card-kicker">CELEBRAMOS</span>
            <strong>30</strong><i>años</i><small>15 · 06 · 2027</small>
          </div>
          <div className="hero-phone">
            <div className="phone-bar"><span>9:41</span><i /></div>
            <div className="phone-invite">
              <span className="phone-flower">❀</span>
              <small>NOS CASAMOS</small>
              <strong>Sofía <i>&</i> Juan</strong>
              <span>7 de noviembre de 2027</span>
              <span className="phone-button">CONFIRMAR ASISTENCIA</span>
            </div>
          </div>
          <div className="hero-card hero-card--front" aria-hidden="true">
            <span>❧</span><small>TE INVITAMOS</small><strong>Lu & Maxi</strong><i>05 · 10 · 2027</i>
          </div>
          <div className="floating-note floating-note--top"><span>✓</span><b>Respuesta recibida</b><small>María confirmó para 2</small></div>
          <div className="floating-note floating-note--bottom"><span>✦</span><b>Tu diseño, tus reglas</b><small>Editalo desde el panel</small></div>
        </div>
      </section>

      <section className="metrics" aria-label="Características de la plataforma">
        {METRICS.map(([value, label], index) => (
          <div className="metric" key={label} data-reveal style={{ '--delay': `${index * 70}ms` } as CSSProperties}>
            <strong>{value}</strong><span>{label}</span>
          </div>
        ))}
      </section>

      <section className="section templates-section" id="plantillas">
        <div className="section-inner">
          <div className="section-heading" data-reveal>
            <div><p className="section-eyebrow">COLECCIÓN DE DISEÑOS</p><h2 className="section-title">Encontrá el estilo que <em>habla de ustedes.</em></h2></div>
            <p className="section-desc">Cada tema cambia su tipografía, composición, colores y movimiento. Todos se adaptan a cualquier pantalla.</p>
          </div>
          <div className="templates-grid">
            {THEMES.map((theme, index) => (
              <Link
                href={`/temas/${theme.id}?apertura=envelope`}
                target="_blank"
                rel="noreferrer"
                key={theme.id}
                className="tpl-card"
                data-reveal
                data-theme-card={theme.id}
                style={{ '--tpl-bg': theme.background, '--tpl-accent': theme.color, '--tpl-text': theme.ink, '--delay': `${(index % 3) * 80}ms` } as CSSProperties}
                aria-label={`Ver invitación ${theme.name}`}
              >
                <div className="tpl-preview">
                  <span className="tpl-index">0{index + 1}</span>
                  <span className="tpl-symbol">{theme.symbol}</span>
                  <small>UNA FECHA PARA RECORDAR</small>
                  <strong>{index % 2 ? 'Vale & Nico' : 'Sofía & Juan'}</strong>
                  <span className="tpl-date">07 · 11 · 2027</span>
                  <i>Confirmar asistencia</i>
                </div>
                <div className="tpl-footer"><span><strong>{theme.name}</strong><small>{theme.detail}</small></span><b aria-hidden="true">↗</b></div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="section experience-section" id="experiencia">
        <div className="section-inner experience-grid">
          <div className="experience-copy" data-reveal>
            <p className="section-eyebrow">TODO BAJO CONTROL</p>
            <h2 className="section-title">Una experiencia hermosa para tus invitados. <em>Simple para vos.</em></h2>
            <p className="section-desc">El panel te acompaña desde la elección del diseño hasta el último “sí, voy”. Cambiá textos, revisá respuestas y organizá regalos sin mensajes perdidos.</p>
            <ul className="experience-list">
              <li><span>01</span><div><b>Editor en tiempo real</b><small>Modificá nombres, fecha, lugar, colores y contenido.</small></div></li>
              <li><span>02</span><div><b>Confirmaciones ordenadas</b><small>Consultá asistentes y acompañantes desde un único panel.</small></div></li>
              <li><span>03</span><div><b>Regalos sin duplicados</b><small>Cada regalo se reserva una sola vez y queda registrado.</small></div></li>
            </ul>
            <Link href="/registro" className="text-link">Empezar ahora <span>→</span></Link>
          </div>

          <div className="product-scene" data-reveal aria-label="Vista previa del panel de gestión">
            <div className="panel-preview">
              <aside><span className="panel-brand">✦</span><i /><i /><i /><i /></aside>
              <div className="panel-main">
                <div className="panel-top"><span><small>MI EVENTO</small><b>Hola, Sofía</b></span><i /></div>
                <div className="panel-stats"><span><b>84</b><small>Invitados</small></span><span><b>62</b><small>Confirmados</small></span><span><b>12</b><small>Regalos</small></span></div>
                <div className="panel-chart"><span>Confirmaciones</span><div><i /><i /><i /><i /><i /><i /><i /></div></div>
              </div>
            </div>
            <div className="mini-invite"><span>❀</span><small>NOS CASAMOS</small><strong>Sofía<br/><i>&</i><br/>Juan</strong><b>07 · 11 · 2027</b></div>
            <div className="scene-badge"><span>●</span> Todo actualizado</div>
          </div>
        </div>
      </section>

      <section className="section plans-section" id="planes">
        <div className="section-inner">
          <div className="center-heading" data-reveal>
            <p className="section-eyebrow">UNA OPCIÓN PARA CADA EVENTO</p>
            <h2 className="section-title">Elegí cuánto querés <em>simplificar.</em></h2>
            <p className="section-desc">Los precios se muestran al crear tu cuenta. Elegís con calma y pagás una sola vez por transferencia.</p>
          </div>
          <div className="plans-grid">
            {PLANS.map((plan, index) => (
              <article className={`plan-card${plan.featured ? ' plan-card--featured' : ''}`} data-reveal key={plan.name} style={{ '--delay': `${index * 90}ms` } as CSSProperties}>
                {plan.featured && <span className="plan-popular">MÁS ELEGIDO</span>}
                <p>{plan.eyebrow}</p><h3>{plan.name}</h3><span className="plan-rule" />
                <p>{plan.description}</p>
                <ul>{plan.features.map(feature => <li key={feature}><span>✓</span>{feature}</li>)}</ul>
                <Link href="/registro">Elegir este plan <span>→</span></Link>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="section steps-section" id="como-funciona">
        <div className="section-inner">
          <div className="center-heading" data-reveal>
            <p className="section-eyebrow">DE LA IDEA AL ENLACE</p>
            <h2 className="section-title">Tres pasos. <em>Cero complicaciones.</em></h2>
          </div>
          <div className="steps-grid">
            {STEPS.map(([number, title, description], index) => (
              <article className="step" data-reveal key={number} style={{ '--delay': `${index * 100}ms` } as CSSProperties}>
                <span className="step-number">{number}</span><span className="step-line" aria-hidden="true" />
                <h3>{title}</h3><p>{description}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="cta-section" id="contacto">
        <div className="cta-glow" aria-hidden="true" />
        <div className="cta-inner" data-reveal>
          <span className="cta-ornament">✦</span>
          <p className="cta-eyebrow">TU EVENTO MERECE ALGO ESPECIAL</p>
          <h2 className="cta-title">Creá una invitación que tus invitados <em>quieran volver a abrir.</em></h2>
          <p className="cta-desc">Abrí tu cuenta gratis, explorá todos los diseños y elegí la experiencia ideal para tu evento.</p>
          <div className="cta-buttons"><Link href="/registro" className="btn-primary btn-lg">Crear mi invitación <span>→</span></Link><Link href="/login" className="btn-ghost-gold btn-lg">Ya tengo cuenta</Link></div>
        </div>
      </section>

      <footer className="footer">
        <div className="footer-inner">
          <Link href="#inicio" className="brand brand--footer"><span className="brand-mark">✦</span><span><strong>INVITACIONES</strong><small>DIGITALES</small></span></Link>
          <p>Diseños digitales para momentos que quedan.</p>
          <div className="footer-links"><a href="#plantillas">Diseños</a><a href="#experiencia">Experiencia</a><a href="#planes">Planes</a><Link href="/login">Panel cliente</Link></div>
          <p className="footer-copy">© {new Date().getFullYear()} Invitaciones Digitales · Hecho con cuidado en Argentina</p>
        </div>
      </footer>
    </main>
  )
}
