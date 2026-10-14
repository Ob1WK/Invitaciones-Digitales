// Notificaciones push para el administrador por ntfy (app gratuita para iPhone y Android).
// Sin NTFY_TOPIC no hace nada. El nombre del canal es el "secreto": usá uno largo y aleatorio.
// Se publica en JSON para que los acentos lleguen bien.

type Notice = { title: string; message: string; path?: string; priority?: 3 | 4 | 5; tags?: string[] }

export async function notifyAdmin({ title, message, path, priority = 4, tags }: Notice) {
  const topic = process.env.NTFY_TOPIC?.trim()
  if (!topic) return false
  const server = (process.env.NTFY_SERVER?.trim() || 'https://ntfy.sh').replace(/\/+$/, '')
  const base = process.env.NEXT_PUBLIC_APP_URL?.trim().replace(/\/+$/, '')
  try {
    const res = await fetch(server, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(process.env.NTFY_TOKEN ? { Authorization: `Bearer ${process.env.NTFY_TOKEN}` } : {}),
      },
      body: JSON.stringify({
        topic, title, message, priority, tags,
        // Al tocar la notificación abre el panel de administración.
        ...(base && path ? { click: base + path } : {}),
      }),
      signal: AbortSignal.timeout(8000),
    })
    if (!res.ok) console.error('[ntfy] Respuesta inesperada:', res.status)
    return res.ok
  } catch (error) {
    console.error('[ntfy] No se pudo enviar la notificación:', error)
    return false
  }
}
