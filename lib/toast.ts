// Avisos y confirmaciones globales. El componente Toaster del layout raíz los muestra.
export type ToastTone = 'success' | 'error' | 'info'
export type ConfirmOptions = { title: string; message?: string; confirmLabel?: string; cancelLabel?: string; tone?: 'danger' | 'default' }

export function toast(message: string, tone: ToastTone = 'info') {
  if (typeof window === 'undefined') return
  window.dispatchEvent(new CustomEvent('app:toast', { detail: { message, tone } }))
}

export function confirmAction(options: ConfirmOptions): Promise<boolean> {
  if (typeof window === 'undefined') return Promise.resolve(false)
  return new Promise(resolve => {
    window.dispatchEvent(new CustomEvent('app:confirm', { detail: { ...options, resolve } }))
  })
}
