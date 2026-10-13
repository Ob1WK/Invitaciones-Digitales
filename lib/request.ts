import { toast } from './toast'

// Centraliza los errores de red y evita mostrar cambios que no se guardaron.
export async function request(url: string, options?: RequestInit) {
  try {
    const res = await fetch(url, options)
    if (!res.ok) {
      const data = await res.clone().json().catch(() => null)
      toast(data?.error || 'No se pudo guardar el cambio. Intentá nuevamente.', 'error')
    }
    return res
  } catch {
    toast('No pudimos conectar. Tus cambios todavía no se guardaron.', 'error')
    return new Response('{}', { status: 503, headers: { 'Content-Type': 'application/json' } })
  }
}

// Envía JSON y devuelve los datos, o lanza un Error con el mensaje del servidor.
export async function sendJson<T = Record<string, unknown>>(url: string, method: string, body?: unknown): Promise<T> {
  let res: Response
  try {
    res = await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: body === undefined ? undefined : JSON.stringify(body) })
  } catch {
    throw new Error('No pudimos conectar. Revisá tu conexión e intentá nuevamente.')
  }
  const data = await res.json().catch(() => null)
  if (!res.ok) throw new Error(data?.error || 'No pudimos completar la acción. Intentá nuevamente.')
  return data as T
}
