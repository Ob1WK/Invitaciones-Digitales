import type { CSSProperties } from 'react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { PLANS, THEMES, money } from '@/lib/catalog'
import { SITE_DESCRIPTION, SITE_NAME, SITE_TITLE, absoluteUrl, jsonLd, whatsappLink } from '@/lib/site'
import Icon from '@/components/ui/Icon'
import LandingNav from '@/components/landing/LandingNav'
import RevealOnScroll from '@/components/landing/RevealOnScroll'

// Los precios y el WhatsApp salen de la base: la página se regenera sola cada minuto y al guardarlos en el panel de administración.
export const revalidate = 60

export const metadata: Metadata = {
  title: { absolute: `${SITE_NAME} · ${SITE_TITLE}` },
  description: SITE_DESCRIPTION,
  alternates: { canonical: '/' },
  openGraph: { url: '/' },
}

async function loadPrices(): Promise<Record<string, number | null>> {
  try {
    // Import dinámico: si falta la configuración de la base, la landing se muestra igual, sin precios.
    const { getPlanPrices } = await import('@/lib/checkout')
    return await getPlanPrices()
  } catch (error) {
    console.warn('No se pudieron leer los precios de los planes:', error instanceof Error ? error.message : error)
    return {}
  }
}

// Sin número configurado (o sin 006-origen-y-contacto.sql) no se muestra el botón.
async function loadWhatsapp() {
  try {
    const { getContactWhatsapp } = await import('@/lib/checkout')
    return await getContactWhatsapp()
  } catch { return '' }
}

const WHATSAPP_MESSAGE = '¡Hola! Tengo una consulta sobre las invitaciones digitales.'

// [tipo de evento de la vista previa, diseño sugerido, título, descripción]
const OCCASIONS = [
  ['casamiento', 'romantico', 'Invitaciones digitales para casamientos', 'Un diseño romántico, art deco o editorial para el día más esperado, con itinerario, ubicación y lista de regalos.'],
  ['quince', 'artdeco', 'Invitaciones digitales para 15 años', 'Estilos con presencia para una fiesta que se empieza a disfrutar desde la invitación, con música y apertura animada.'],
  ['cumpleanos', 'moderno', 'Invitaciones digitales para cumpleaños', 'Colores y tipografías con carácter para festejos de cualquier edad, con confirmación de asistencia en un toque.'],
  ['bautismo', 'boho', 'Invitaciones para bautismos y comuniones', 'Tonos cálidos y formas orgánicas para celebraciones íntimas en familia, fáciles de compartir por WhatsApp.'],
  ['babyshower', 'acuarela', 'Invitaciones para baby shower y fiestas infantiles', 'Manchas de color y movimiento suave, con dress code, mapa y lista de regalos para que nadie repita.'],
  ['empresa', 'editorial', 'Invitaciones digitales para eventos y empresas', 'Un formato sobrio y ordenado para cenas, lanzamientos y encuentros, con confirmación y control de invitados.'],
] as const

const FAQ = [
  ['¿Qué es una invitación digital y cómo la comparto?', 'Es una invitación online con un enlace propio. La compartís por WhatsApp, redes sociales o mail, y tus invitados la abren desde el celular: ven la fecha, el lugar, el itinerario y confirman asistencia sin instalar nada.'],
  ['¿Para qué eventos sirven las invitaciones digitales?', 'Para casamientos, cumpleaños de 15, cumpleaños, bautismos, comuniones, baby showers y eventos de empresa. Elegís un estilo, cargás los datos de tu evento y la invitación queda lista.'],
  ['¿Cómo confirman asistencia mis invitados?', 'Desde la propia invitación, indicando si van y con cuántas personas. En el plan Esencial la confirmación llega por WhatsApp; en los planes Organizada y Completa las respuestas se guardan en tu panel, ordenadas, y podés exportarlas a Excel.'],
  ['¿Puedo armar una lista de regalos online?', 'Sí, con el plan Completa. Cargás los regalos y tus invitados reservan el que quieren: cada uno se puede reservar una sola vez, así nadie repite. También podés mostrar tu alias o CBU para quienes prefieran regalar por transferencia.'],
  ['¿Cómo se paga y qué incluye el precio?', 'Se paga una sola vez por transferencia bancaria. Cuando verificamos el pago, habilitamos tu invitación para que la edites y la publiques. Los precios de cada plan están en la sección de planes.'],
  ['¿Hasta cuándo está publicada mi invitación?', 'Queda publicada hasta 30 días después de la fecha de tu evento. Pasado ese plazo se elimina, junto con la lista de invitados y los regalos. Antes te avisamos por email y podés exportar tu lista a Excel desde el panel.'],
  ['¿Puedo cambiar la invitación después de publicarla?', 'Sí. Desde el editor modificás nombres, fecha, lugar, colores, mensaje, mapa, itinerario, vestimenta, música y fotos cuando quieras. El enlace sigue siendo el mismo y los cambios se ven al instante.'],
  ['¿Necesito conocimientos de diseño o programación?', 'No. Elegís entre 6 estilos y 6 aperturas animadas, completás un formulario y ves la vista previa en el momento, en versión celular o escritorio.'],
  ['¿Se ve bien en el celular?', 'Sí. Las invitaciones están pensadas primero para el celular, que es donde tus invitados las van a abrir, y también se adaptan a tablets y computadoras.'],
] as const

const STEPS = [
  ['01', 'Elegís tu experiencia', 'Creás tu cuenta y combinás plan, estilo y apertura. Podés probar cada opción antes de decidir.'],
  ['02', 'Confirmamos tu pago', 'Transferís y avisás desde el panel. Cuando verificamos el pago, habilitamos tu invitación.'],
  ['03', 'Editás y compartís', 'Personalizás cada detalle, publicás tu enlace y seguís las respuestas sin depender de nadie.'],
]

const METRICS = [
  ['06', 'estilos con identidad'],
  ['06', 'aperturas animadas'],
  ['100%', 'editable por vos'],
  ['24/7', 'tu invitación online'],
]

export default async function LandingPage() {
  const [prices, whatsapp] = await Promise.all([loadPrices(), loadWhatsapp()])
  const structuredData = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Organization',
        '@id': absoluteUrl('/#organization'),
        name: SITE_NAME,
        url: absoluteUrl('/'),
        logo: absoluteUrl('/icons/icon-512.png'),
        areaServed: { '@type': 'Country', name: 'Argentina' },
      },
      {
        '@type': 'WebSite',
        '@id': absoluteUrl('/#website'),
        url: absoluteUrl('/'),
        name: SITE_NAME,
        description: SITE_DESCRIPTION,
        inLanguage: 'es-AR',
        publisher: { '@id': absoluteUrl('/#organization') },
      },
      {
        '@type': 'Service',
        '@id': absoluteUrl('/#service'),
        name: 'Invitaciones digitales con confirmación de asistencia y lista de regalos',
        serviceType: 'Invitaciones digitales',
        description: SITE_DESCRIPTION,
        provider: { '@id': absoluteUrl('/#organization') },
        areaServed: { '@type': 'Country', name: 'Argentina' },
        url: absoluteUrl('/'),
        hasOfferCatalog: {
          '@type': 'OfferCatalog',
          name: 'Planes',
          itemListElement: PLANS.filter(plan => prices[plan.id]).map(plan => ({
            '@type': 'Offer',
            name: `Plan ${plan.name}`,
            description: plan.description,
            price: String(prices[plan.id]),
            priceCurrency: 'ARS',
            availability: 'https://schema.org/InStock',
            url: absoluteUrl('/registro'),
          })),
        },
      },
      {
        '@type': 'FAQPage',
        '@id': absoluteUrl('/#preguntas'),
        mainEntity: FAQ.map(([question, answer]) => ({ '@type': 'Question', name: question, acceptedAnswer: { '@type': 'Answer', text: answer } })),
      },
    ],
  }

  return (
    <main className="landing">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(structuredData) }} />
      <a href="#plantillas" className="skip-link">Saltar al contenido</a>
      <LandingNav />
      <RevealOnScroll />

      <section className="hero" id="inicio">
        <div className="hero-aura" aria-hidden="true" />
        <div className="hero-content">
          <p className="hero-eyebrow"><span>✦</span> Tu evento empieza acá</p>
          <h1 className="hero-title">
            Invitaciones digitales que se sienten <em>tan únicas como tu historia.</em>
          </h1>
          <p className="hero-desc">
            Diseñá y compartí tu invitación digital para casamientos, 15 años, cumpleaños y todo tipo de eventos. Confirmaciones de asistencia, lista de regalos y cada detalle, en un solo lugar.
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

      <section className="section occasions-section" id="ocasiones">
        <div className="section-inner">
          <div className="center-heading" data-reveal>
            <p className="section-eyebrow">PARA CADA CELEBRACIÓN</p>
            <h2 className="section-title">Invitaciones digitales para <em>cada ocasión.</em></h2>
            <p className="section-desc">Un estilo para cada momento: elegí el que mejor acompaña tu evento y personalizalo con tus datos, tus colores y tu música.</p>
          </div>
          <div className="occasions-grid">
            {OCCASIONS.map(([occasion, theme, title, description], index) => (
              <Link href={`/temas/${theme}?ocasion=${occasion}`} className="occasion" data-reveal key={title} style={{ '--delay': `${(index % 3) * 80}ms` } as CSSProperties}>
                <h3>{title}</h3><p>{description}</p>
                <span>Ver el diseño <b aria-hidden="true">→</b></span>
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
            <p className="section-desc">Pagás una sola vez por transferencia bancaria y tu invitación queda habilitada para editar y compartir.</p>
          </div>
          <div className="plans-grid">
            {PLANS.map((plan, index) => (
              <article className={`plan-card${'featured' in plan ? ' plan-card--featured' : ''}`} data-reveal key={plan.name} style={{ '--delay': `${index * 90}ms` } as CSSProperties}>
                {'featured' in plan && <span className="plan-popular">MÁS ELEGIDO</span>}
                <p>{plan.eyebrow}</p><h3>{plan.name}</h3>
                <div className="plan-price">
                  {prices[plan.id]
                    ? <><strong>{money(prices[plan.id]!, true)}</strong><small>pago único</small></>
                    : <small>Precio a confirmar</small>}
                </div>
                <span className="plan-rule" />
                <p>{plan.description}</p>
                <ul>{plan.features.map(feature => <li key={feature}><span>✓</span>{feature}</li>)}</ul>
                <Link href="/registro" aria-label={`Elegir el plan ${plan.name}`}>Elegir este plan <span aria-hidden="true">→</span></Link>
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

      <section className="section faq-section" id="preguntas">
        <div className="section-inner faq-inner">
          <div className="center-heading" data-reveal>
            <p className="section-eyebrow">PREGUNTAS FRECUENTES</p>
            <h2 className="section-title">Todo lo que querés saber <em>antes de empezar.</em></h2>
          </div>
          <div className="faq-list">
            {FAQ.map(([question, answer], index) => (
              <details className="faq-item" data-reveal key={question} style={{ '--delay': `${(index % 4) * 60}ms` } as CSSProperties}>
                <summary><h3>{question}</h3><span aria-hidden="true" /></summary>
                <p>{answer}</p>
              </details>
            ))}
          </div>
          {whatsapp && <p className="faq-contact" data-reveal>¿Te quedó otra duda? <a href={whatsappLink(whatsapp, WHATSAPP_MESSAGE)} target="_blank" rel="noopener">Escribinos por WhatsApp</a> y te respondemos.</p>}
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
          <a href="#inicio" className="brand brand--footer"><span className="brand-mark">✦</span><span><strong>INVITACIONES</strong><small>DIGITALES</small></span></a>
          <p>Diseños digitales para momentos que quedan.</p>
          <div className="footer-links"><a href="#plantillas">Diseños</a><a href="#experiencia">Experiencia</a><a href="#ocasiones">Ocasiones</a><a href="#planes">Planes</a><a href="#preguntas">Preguntas</a><Link href="/registro">Crear cuenta</Link><Link href="/login">Panel cliente</Link><Link href="/terminos">Términos</Link><Link href="/privacidad">Privacidad</Link></div>
          <p className="footer-copy">© {new Date().getFullYear()} Invitaciones Digitales · Hecho con cuidado en Argentina</p>
        </div>
      </footer>

      {whatsapp && <a href={whatsappLink(whatsapp, WHATSAPP_MESSAGE)} className="whatsapp-float" target="_blank" rel="noopener" aria-label="Consultanos por WhatsApp">
        <Icon name="whatsapp" size={26} /><span>¿Consultas?</span>
      </a>}
    </main>
  )
}
