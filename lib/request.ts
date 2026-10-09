// Centraliza los errores de red y evita mostrar cambios que no se guardaron.
export async function request(url: string, options?: RequestInit) {
  try {
    const res = await fetch(url, options)
    if (!res.ok) {
      const data = await res.clone().json().catch(() => null)
      window.alert(data?.error || 'No se pudo guardar el cambio. Intentá nuevamente.')
    }
    return res
  } catch {
    window.alert('No pudimos conectar. Tus cambios todavía no se guardaron.')
    return new Response('{}', { status: 503, headers: { 'Content-Type': 'application/json' } })
  }
}
