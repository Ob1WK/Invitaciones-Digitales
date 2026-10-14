import type { Metadata } from 'next'
import Link from 'next/link'
import LegalPage from '@/components/legal/LegalPage'
import s from '@/components/legal/legal.module.css'
import { CONTACT_EMAIL, LEGAL_ENTITY, SITE_NAME, pageSeo } from '@/lib/site'

export const metadata: Metadata = pageSeo({
  title: 'Términos y condiciones',
  description: 'Condiciones del servicio de invitaciones digitales: planes, pago, plazo de publicación y eliminación, y responsabilidades.',
  path: '/terminos',
})

export default function TermsPage() {
  return <LegalPage title="Términos y condiciones">
    <p>Estos términos regulan el uso de {SITE_NAME} (el «Servicio»), una plataforma para crear, publicar y administrar invitaciones digitales para eventos. Al crear una cuenta aceptás estas condiciones.</p>
    {LEGAL_ENTITY && <p className={s.note}>Titular del servicio: {LEGAL_ENTITY}.</p>}

    <h2>1. Qué ofrece el Servicio</h2>
    <p>Podés elegir un plan, un diseño y una apertura animada, completar los datos de tu evento y compartir un enlace con tus invitados. Según el plan contratado, el Servicio incluye confirmación de asistencia por WhatsApp, un panel de invitados con confirmaciones y una lista de regalos.</p>

    <h2>2. Tu cuenta</h2>
    <p>Sos responsable de la veracidad de tus datos y de mantener la confidencialidad de tu contraseña. Podés recuperarla desde la pantalla de ingreso mediante tu email. Avisanos si detectás un uso no autorizado de tu cuenta.</p>

    <h2>3. Planes, precio y pago</h2>
    <ul>
      <li>El precio de cada plan figura en el sitio al momento de hacer el pedido y es un <strong>pago único</strong> por invitación.</li>
      <li>El pago se realiza por transferencia bancaria a los datos que se muestran en tu panel. Una vez que avisás la transferencia, la verificamos manualmente y habilitamos tu invitación.</li>
      <li>Hasta que el pago esté verificado, la invitación no se publica ni el editor está disponible.</li>
      <li>Podés mejorar tu plan después de contratarlo abonando la diferencia de precio. No se admite pasar a un plan inferior.</li>
    </ul>

    <h2>4. Plazo de publicación y eliminación</h2>
    <p>Tu invitación permanece publicada hasta <strong>30 días después de la fecha del evento</strong> que cargaste. Pasado ese plazo se elimina de forma definitiva, junto con la lista de invitados, las respuestas recibidas, la lista de regalos y los archivos que hayas subido. Te avisamos por email antes de que ocurra, y podés exportar tu lista de invitados a Excel desde el panel.</p>
    <p>Si cambiás la fecha del evento, el plazo se recalcula con la nueva fecha. Una vez eliminada la invitación no es posible recuperarla.</p>

    <h2>5. Contenido que cargás</h2>
    <p>Los textos, fotos, música y demás contenido que subas son tu responsabilidad. Declarás tener derecho a usarlos y no podés cargar contenido ilegal, que infrinja derechos de terceros, que sea engañoso, ofensivo o que vulnere la privacidad de otras personas. Podemos suspender o retirar contenido que incumpla estas condiciones.</p>

    <h2>6. Datos de tus invitados</h2>
    <p>Al cargar nombres y teléfonos de tus invitados actuás como responsable de esos datos y declarás contar con su consentimiento o con una razón legítima para invitarlos. Nosotros los tratamos únicamente para prestarte el Servicio, tal como se describe en la <Link href="/privacidad">Política de privacidad</Link>.</p>

    <h2>7. Uso aceptable</h2>
    <p>No está permitido usar el Servicio para enviar comunicaciones masivas no solicitadas, intentar acceder a cuentas ajenas, interferir con su funcionamiento ni automatizar el acceso de manera abusiva. Aplicamos límites de uso para proteger a todos los usuarios.</p>

    <h2>8. Disponibilidad</h2>
    <p>Trabajamos para que el Servicio esté disponible de forma continua, pero no garantizamos que funcione sin interrupciones ni errores. Hacemos copias de seguridad periódicas de la información. El Servicio depende de proveedores externos (alojamiento, correo electrónico) que pueden presentar fallas ajenas a nuestro control.</p>

    <h2>9. Limitación de responsabilidad</h2>
    <p>En la medida permitida por la ley, nuestra responsabilidad se limita al importe que hayas abonado por el plan contratado. No respondemos por la asistencia o inasistencia de tus invitados, por errores en los datos que cargues ni por el uso que terceros hagan del enlace de tu invitación si lo compartís públicamente.</p>

    <h2>10. Cambios en estos términos</h2>
    <p>Podemos actualizar estas condiciones. Publicaremos la versión vigente en esta página con su fecha de actualización. El uso del Servicio después del cambio implica su aceptación.</p>

    <h2>11. Ley aplicable y contacto</h2>
    <p>Estos términos se rigen por las leyes de la República Argentina. Para consultas, reclamos o pedidos relacionados con el pago o la eliminación de tu invitación, escribinos a <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.</p>
  </LegalPage>
}
