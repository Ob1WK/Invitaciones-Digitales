import type { Metadata } from 'next'
import LegalPage from '@/components/legal/LegalPage'
import s from '@/components/legal/legal.module.css'
import { CONTACT_EMAIL, LEGAL_ENTITY, SITE_NAME, pageSeo } from '@/lib/site'

export const metadata: Metadata = pageSeo({
  title: 'Política de privacidad',
  description: 'Qué datos personales tratamos, para qué, cuánto tiempo los conservamos y cómo ejercer tus derechos.',
  path: '/privacidad',
})

export default function PrivacyPage() {
  return <LegalPage title="Política de privacidad">
    <p>En {SITE_NAME} tratamos datos personales para que puedas crear tu invitación, recibir confirmaciones y organizar tu evento. Esta política explica qué datos tratamos, con qué finalidad y cuáles son tus derechos, conforme a la Ley N° 25.326 de Protección de los Datos Personales de la República Argentina.</p>
    {LEGAL_ENTITY && <p className={s.note}>Responsable del tratamiento: {LEGAL_ENTITY}.</p>}

    <h2>1. Qué datos tratamos</h2>
    <ul>
      <li><strong>De los clientes:</strong> nombre, email, contraseña (almacenada cifrada), datos del pedido y de la transferencia que informás, los datos del evento que cargues (nombres, fecha, lugar, textos, fotos y música) y, al registrarte, cómo nos conociste (si lo respondés) y el canal por el que llegaste al sitio (por ejemplo, un enlace de Instagram o el dominio de la página de origen).</li>
      <li><strong>De los invitados:</strong> nombre, teléfono (si el cliente lo carga), cantidad de personas, estado de la respuesta, mensaje opcional y, si usan su enlace personal, la fecha en que lo abrieron.</li>
      <li><strong>Técnicos:</strong> dirección IP y datos básicos de la conexión, usados para prevenir abusos y proteger el Servicio.</li>
    </ul>

    <h2>2. Para qué los usamos</h2>
    <ul>
      <li>Prestar el Servicio: mostrar la invitación, recibir y ordenar las confirmaciones y gestionar la lista de regalos.</li>
      <li>Enviarte emails relacionados con tu cuenta: verificación, recuperación de contraseña, estado del pedido y avisos sobre tu invitación.</li>
      <li>Verificar pagos, prevenir fraudes y abusos, y mejorar el funcionamiento del sitio.</li>
    </ul>
    <p>No vendemos datos personales ni los usamos para publicidad de terceros.</p>

    <h2>3. Quién carga los datos de los invitados</h2>
    <p>La lista de invitados la carga el anfitrión (nuestro cliente), que decide a quién invitar. Cuando respondés una invitación, tus datos quedan disponibles para ese anfitrión y para el Servicio, únicamente con la finalidad de organizar el evento.</p>

    <h2>4. Cuánto tiempo los conservamos</h2>
    <p>La invitación y todos los datos asociados (invitados, respuestas, regalos y archivos) se eliminan <strong>30 días después de la fecha del evento</strong>. Los datos de la cuenta se conservan mientras la cuenta esté activa. Podés pedir su eliminación en cualquier momento.</p>

    <h2>5. Con quién los compartimos</h2>
    <p>Para prestar el Servicio usamos proveedores que tratan datos por nuestra cuenta: alojamiento de la aplicación, servidor de base de datos, envío de emails y, de forma opcional, una herramienta de medición de visitas sin cookies. Estos proveedores pueden estar ubicados fuera de la Argentina. Solo accederán a la información necesaria para su función.</p>

    <h2>6. Cookies</h2>
    <p>Usamos una única cookie técnica de sesión, necesaria para mantenerte conectado en el panel. Además, el sitio guarda en tu navegador, durante 60 días, el canal por el que llegaste, para asociarlo a tu cuenta solo si te registrás y así saber qué canales funcionan. No usamos cookies publicitarias ni de seguimiento de terceros.</p>

    <h2>7. Seguridad</h2>
    <p>Aplicamos medidas técnicas para proteger los datos: contraseñas cifradas, conexiones cifradas, límites de acceso y copias de seguridad. Ningún sistema es infalible, pero trabajamos para reducir los riesgos.</p>

    <h2>8. Tus derechos</h2>
    <p>Podés acceder a tus datos personales, rectificarlos, actualizarlos o solicitar su supresión escribiendo a <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>. Si sos invitado y querés que eliminemos tu respuesta, también podés pedírselo al anfitrión o escribirnos.</p>
    <p className={s.note}>La Agencia de Acceso a la Información Pública, en su carácter de Órgano de Control de la Ley N° 25.326, tiene la atribución de atender las denuncias y reclamos que interpongan quienes resulten afectados en sus derechos por incumplimiento de las normas vigentes en materia de protección de datos personales.</p>

    <h2>9. Cambios</h2>
    <p>Podemos actualizar esta política. La versión vigente es la publicada en esta página, con su fecha de actualización.</p>
  </LegalPage>
}
