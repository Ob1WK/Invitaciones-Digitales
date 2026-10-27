import type { Instrumentation } from 'next'

// Errores del servidor: quedan en el log estructurado (Vercel Logs) y, si está configurado, se avisa por email al administrador.
// Se limita a un aviso cada 15 minutos por ruta para no llenar la casilla si algo se cae.
export const onRequestError: Instrumentation.onRequestError = async (error, request, context) => {
  const err = error as { message?: string; digest?: string; stack?: string }
  console.error(JSON.stringify({
    level: 'error', source: 'request', path: request.path, method: request.method,
    route: context.routePath, kind: context.routeType, digest: err.digest, message: err.message, stack: err.stack?.split('\n').slice(0, 6).join('\n'),
  }))
  if (process.env.NEXT_RUNTIME !== 'nodejs') return
  // Escáneres que mandan POST con cabeceras de Next a rutas inexistentes (p. ej. /index): queda en el log, pero no vale un aviso.
  if (request.method === 'POST' && err.message?.startsWith('Expected RSC response')) return
  const to = process.env.ADMIN_EMAIL
  if (!process.env.NTFY_TOPIC && (!to || !process.env.RESEND_API_KEY)) return
  try {
    const { allow } = await import('@/lib/rate-limit')
    if (!await allow(`error-mail:${context.routePath}`, 1, 900)) return
    const { notifyAdmin } = await import('@/lib/notify')
    await notifyAdmin({ title: 'Error en el sitio', message: `${request.method} ${request.path}: ${err.message ?? 'error sin mensaje'}`.slice(0, 300), priority: 5, tags: ['warning'] })
    if (!to || !process.env.RESEND_API_KEY) return
    const { emails } = await import('@/lib/email')
    await emails.alert(to, `Error en ${context.routePath}`, `${request.method} ${request.path}\n${err.message ?? 'Error sin mensaje'}\nCódigo: ${err.digest ?? '—'}`)
  } catch { /* el aviso es de mejor esfuerzo */ }
}
