import { absoluteUrl, SITE_NAME } from './site'

// Envío por la API de Resend (sin dependencias). Sin RESEND_API_KEY no se envía nada: queda registrado en el log
// y el resto del sitio funciona igual, así el correo es opcional hasta que se configure el proveedor.

const esc = (value: string) => value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

type Message = { to: string; subject: string; html: string; text: string; urgent?: boolean }

export async function sendEmail(message: Message) {
  // Las cuentas de prueba (sandbox) usan un dominio inexistente: no se les escribe.
  if (message.to.toLowerCase().endsWith('.invalid')) return false
  const key = process.env.RESEND_API_KEY
  const from = process.env.EMAIL_FROM
  if (!key || !from) {
    console.warn(`[email] Sin proveedor configurado. No se envió "${message.subject}" a ${message.to}.`)
    return false
  }
  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from, to: message.to, subject: message.subject, html: message.html, text: message.text,
        // Avisos para el administrador: cabeceras de prioridad alta (algunos clientes de correo las respetan).
        ...(message.urgent ? { headers: { 'X-Priority': '1', Importance: 'high', Priority: 'urgent' } } : {}),
      }),
      signal: AbortSignal.timeout(10000),
    })
    if (!res.ok) { console.error('[email] El proveedor rechazó el envío:', res.status, await res.text().catch(() => '')); return false }
    return true
  } catch (error) {
    console.error('[email] No se pudo enviar:', error)
    return false
  }
}

type Layout = { preheader?: string; title: string; paragraphs: string[]; button?: { label: string; href: string }; footnote?: string }

// Plantilla simple, con estilos en línea para que se vea igual en cualquier cliente de correo.
export function render({ preheader, title, paragraphs, button, footnote }: Layout) {
  const html = `<!doctype html><html lang="es"><body style="margin:0;background:#f6f0e8;font-family:Helvetica,Arial,sans-serif;color:#3a2e2a">
${preheader ? `<span style="display:none;max-height:0;overflow:hidden">${esc(preheader)}</span>` : ''}
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:28px 14px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#ffffff;border-radius:16px;padding:32px">
<tr><td>
<p style="margin:0 0 18px;font-size:12px;letter-spacing:.2em;color:#a07a3a">✦ ${esc(SITE_NAME.toUpperCase())}</p>
<h1 style="margin:0 0 16px;font-size:22px;line-height:1.3;color:#2b211d">${esc(title)}</h1>
${paragraphs.map(p => `<p style="margin:0 0 14px;font-size:15px;line-height:1.6">${esc(p)}</p>`).join('')}
${button ? `<p style="margin:22px 0"><a href="${esc(button.href)}" style="display:inline-block;background:#2b211d;color:#ffffff;text-decoration:none;padding:13px 22px;border-radius:999px;font-size:15px">${esc(button.label)}</a></p>` : ''}
${footnote ? `<p style="margin:18px 0 0;font-size:12px;line-height:1.5;color:#8a7d76">${esc(footnote)}</p>` : ''}
</td></tr></table>
<p style="margin:16px 0 0;font-size:12px;color:#8a7d76">${esc(SITE_NAME)} · <a href="${esc(absoluteUrl('/'))}" style="color:#8a7d76">${esc(absoluteUrl('/').replace(/^https?:\/\//, '').replace(/\/$/, ''))}</a></p>
</td></tr></table></body></html>`
  const text = [title, '', ...paragraphs, ...(button ? ['', `${button.label}: ${button.href}`] : []), ...(footnote ? ['', footnote] : [])].join('\n')
  return { html, text }
}

export function mail(to: string, subject: string, layout: Layout, urgent = false) {
  return sendEmail({ to, subject, urgent, ...render(layout) })
}

// Mensajes del sistema. Cada función devuelve si el correo se envió; el flujo que la llama nunca depende del resultado.

export const emails = {
  verify: (to: string, name: string, link: string) => mail(to, 'Confirmá tu email', {
    preheader: 'Un toque y tu cuenta queda verificada.',
    title: `Hola${name ? `, ${name.split(' ')[0]}` : ''}: confirmá tu email`,
    paragraphs: ['Con este paso nos aseguramos de poder avisarte cuando tu invitación esté lista y cuando tus invitados respondan.'],
    button: { label: 'Confirmar mi email', href: link },
    footnote: 'El enlace vale 3 días. Si no creaste una cuenta, ignorá este mensaje.',
  }),
  reset: (to: string, link: string) => mail(to, 'Restablecé tu contraseña', {
    preheader: 'Elegí una contraseña nueva.',
    title: 'Restablecé tu contraseña',
    paragraphs: ['Recibimos un pedido para cambiar la contraseña de tu cuenta. Tocá el botón para elegir una nueva.'],
    button: { label: 'Elegir contraseña nueva', href: link },
    footnote: 'El enlace vale 1 hora y se puede usar una sola vez. Si no lo pediste vos, ignorá este mensaje: tu contraseña no cambia.',
  }),
  orderReceived: (to: string, planName: string, price: string) => mail(to, 'Recibimos tu pedido', {
    title: 'Recibimos tu pedido',
    paragraphs: [
      `Elegiste el plan ${planName} por ${price}. Para habilitar tu invitación transferí ese importe a los datos que ves en tu panel y avisanos desde ahí, con el titular o la referencia de la transferencia.`,
      'Cuando verifiquemos el pago te escribimos y ya podés editar y compartir tu invitación.',
    ],
    button: { label: 'Ir a mi panel', href: absoluteUrl('/dashboard') },
  }),
  paymentApproved: (to: string, name: string, how: 'paid' | 'gift' | 'coupon' = 'paid') => mail(to, '¡Tu invitación está habilitada!', {
    preheader: 'Ya podés editarla y compartirla.',
    title: `¡Listo${name ? `, ${name.split(' ')[0]}` : ''}! Tu invitación está habilitada`,
    paragraphs: [
      `${how === 'gift' ? 'Te habilitamos la invitación como un regalo nuestro.' : how === 'coupon' ? 'Tu cupón cubrió el total, así que no hay nada para transferir.' : 'Verificamos tu pago.'} Ya podés completar los datos de tu evento, ver la vista previa y compartir el enlace con tus invitados.`,
      'Tené en cuenta que la invitación se mantiene publicada hasta 30 días después de la fecha del evento y luego se elimina junto con la lista de invitados. Antes de eso te avisamos por este medio.',
    ],
    button: { label: 'Editar mi invitación', href: absoluteUrl('/dashboard/editar') },
  }),
  paymentSuspended: (to: string) => mail(to, 'Tu cuenta fue suspendida', {
    title: 'Suspendimos tu invitación',
    paragraphs: ['Tu invitación dejó de estar publicada. Si creés que es un error, respondé este mensaje y lo revisamos.'],
  }),
  newClient: (to: string, name: string, email: string) => mail(to, `Cliente nuevo: ${name}`, {
    title: 'Se registró un cliente nuevo',
    paragraphs: [`${name} (${email}) creó una cuenta.`, 'Todavía no hizo el pedido: te avisamos cuando elija un plan y cuando avise su transferencia.'],
    button: { label: 'Ver clientes', href: absoluteUrl('/admin/clientes') },
  }, true),
  upgradeReported: (to: string, client: string, planName: string, amount: string, reference: string) => mail(to, `Mejora de plan avisada: ${client}`, {
    title: 'Hay una mejora de plan para revisar',
    paragraphs: [`${client} quiere pasar al plan ${planName} y avisó una transferencia por ${amount}.`, `Referencia: ${reference}`],
    button: { label: 'Revisar en administración', href: absoluteUrl('/admin') },
  }, true),
  upgradeApproved: (to: string, name: string, planName: string) => mail(to, `Tu plan ahora es ${planName}`, {
    title: `¡Listo${name ? `, ${name.split(' ')[0]}` : ''}! Mejoraste a ${planName}`,
    paragraphs: ['Verificamos la diferencia y tu plan ya está actualizado. Las nuevas funciones aparecen en tu panel.'],
    button: { label: 'Ir a mi panel', href: absoluteUrl('/dashboard') },
  }),
  paymentReported: (to: string, client: string, amount: string, reference: string) => mail(to, `Pago avisado: ${client}`, {
    title: 'Hay un pago para revisar',
    paragraphs: [`${client} avisó una transferencia por ${amount}.`, `Referencia: ${reference}`],
    button: { label: 'Revisar en administración', href: absoluteUrl('/admin') },
  }, true),
  newRsvp: (to: string, eventName: string, guest: string, status: 'confirmed' | 'declined', people: number) => mail(to, status === 'confirmed' ? `${guest} confirmó su asistencia` : `${guest} no podrá asistir`, {
    title: status === 'confirmed' ? `${guest} confirmó (${people} ${people === 1 ? 'persona' : 'personas'})` : `${guest} no podrá asistir`,
    paragraphs: [`Respuesta nueva para “${eventName}”. Podés ver todas las confirmaciones y exportarlas desde tu panel.`],
    button: { label: 'Ver invitados', href: absoluteUrl('/dashboard/invitados') },
  }),
  expiryWarning: (to: string, eventName: string, deleteOn: string) => mail(to, 'Tu invitación se eliminará pronto', {
    preheader: `Se elimina el ${deleteOn}.`,
    title: `Tu invitación “${eventName}” se elimina el ${deleteOn}`,
    paragraphs: [
      'Pasó tu evento y, como te contamos al contratar, la invitación se elimina 30 días después de la fecha, junto con la lista de invitados, las respuestas y los regalos.',
      'Si querés conservar la lista, exportala a Excel desde tu panel antes de esa fecha.',
    ],
    button: { label: 'Exportar mis invitados', href: absoluteUrl('/dashboard/invitados') },
  }),
  expired: (to: string, eventName: string) => mail(to, 'Tu invitación fue eliminada', {
    title: 'Eliminamos tu invitación',
    paragraphs: [`Pasaron 30 días desde tu evento y “${eventName}” se eliminó junto con sus datos. Gracias por habernos elegido. Cuando tengas otra celebración, tu cuenta sigue activa para crear una nueva.`],
    button: { label: 'Crear una nueva invitación', href: absoluteUrl('/dashboard') },
  }),
  alert: (to: string, subject: string, detail: string) => mail(to, subject, { title: subject, paragraphs: detail.split('\n').filter(Boolean).slice(0, 12) }, true),
}
