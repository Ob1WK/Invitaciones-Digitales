// Eventos de producto para Plausible (sin cookies). Si no está configurado no hace nada.
type Plausible = (event: string, options?: { props?: Record<string, string | number> }) => void

export function track(event: string, props?: Record<string, string | number>) {
  try {
    const plausible = (window as unknown as { plausible?: Plausible }).plausible
    plausible?.(event, props ? { props } : undefined)
  } catch { /* la analítica nunca debe romper la página */ }
}
