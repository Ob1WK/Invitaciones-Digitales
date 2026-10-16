import { useEffect, type RefObject } from 'react'

// Los títulos usan tamaños grandes y fijos por tema: con una palabra larga ("Maximiliano", "Cumpleaños") el navegador
// la partía a la mitad. Esto achica cada título marcado con data-fit hasta que su palabra más larga entre en una línea
// y, si está dentro de una caja de alto fijo (data-fit-box = alto disponible como fracción del ancho), hasta que el texto quepa.
const MIN_PX = 14

function contentHeight(box: HTMLElement) {
  const kids = [...box.children].filter((kid): kid is HTMLElement => kid instanceof HTMLElement && getComputedStyle(kid).position !== 'absolute')
  if (!kids.length) return 0
  const last = kids[kids.length - 1]
  return last.offsetTop + last.offsetHeight - kids[0].offsetTop
}

function fit(el: HTMLElement) {
  el.style.fontSize = ''
  let size = parseFloat(getComputedStyle(el).fontSize)
  // Sin cortes dentro de las palabras, la más larga desborda y deja ver cuánto hay que achicar.
  const parent = el.parentElement!
  const parentStyle = getComputedStyle(parent)
  const room = parent.clientWidth - parseFloat(parentStyle.paddingLeft) - parseFloat(parentStyle.paddingRight)
  el.style.overflowWrap = 'normal'
  const widest = Math.max(el.scrollWidth, ...[...el.children].map(child => child.scrollWidth))
  el.style.overflowWrap = ''
  if (room > 0 && widest > room) {
    size = Math.max(MIN_PX, size * room / widest * .97)
    el.style.fontSize = size + 'px'
  }
  const box = el.closest<HTMLElement>('[data-fit-box]')
  if (!box) return
  const style = getComputedStyle(box)
  const height = box.clientWidth * Number(box.dataset.fitBox) - parseFloat(style.paddingTop) - parseFloat(style.paddingBottom)
  for (let i = 0; i < 4 && size > MIN_PX; i++) {
    const used = contentHeight(box)
    if (used <= height) break
    size = Math.max(MIN_PX, size * Math.max(.6, Math.sqrt(height / used)) * .98)
    el.style.fontSize = size + 'px'
  }
}

export function useFitText(root: RefObject<HTMLElement | null>, deps: unknown[]) {
  useEffect(() => {
    const element = root.current
    if (!element) return
    const run = () => element.querySelectorAll<HTMLElement>('[data-fit]').forEach(fit)
    run()
    let cancelled = false
    // Las tipografías llegan después del primer dibujo y cambian el ancho de cada palabra.
    document.fonts?.ready.then(() => { if (!cancelled) run() })
    let width = element.clientWidth
    const observer = new ResizeObserver(() => {
      if (element.clientWidth === width) return
      width = element.clientWidth
      run()
    })
    observer.observe(element)
    return () => { cancelled = true; observer.disconnect() }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps)
}
