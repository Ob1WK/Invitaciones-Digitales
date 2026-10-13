// Lectura de listas de invitados escritas a mano (TXT o texto pegado): un invitado por línea.
// Formatos admitidos por línea, todos opcionales salvo el nombre:
//   Nazarena y Gabriel
//   Nazarena y Gabriel, 2
//   Familia Gómez; 4; 5491122334455
//   Juan Pérez x2   ·   Juan Pérez (2)   ·   Juan Pérez - 2 personas
export type ParsedGuest = { name: string; phone: string | null; invited_count: number | null }

export const MAX_PARTY = 20
const WORDS = '(?:personas?|pers\\.?|pax|lugares?)'
const HEADER = /^(nombre|nombres|invitado|invitados|lista( de invitados)?|name)$/i

export function parseGuestLine(raw: string): ParsedGuest | null {
  const line = raw.replace(/^﻿/, '').replace(/^\s*(?:[-•*·]|\d{1,3}[.)])\s+/, '').trim()
  if (!line || HEADER.test(line)) return null

  const separator = /[\t;|]/.test(line) ? /[\t;|]/ : /,/
  const tokens = line.split(separator).map(token => token.trim()).filter(Boolean)
  if (!tokens.length) return null

  // De derecha a izquierda: cantidad de personas y teléfono, si vienen como columnas.
  let count: number | null = null
  let phone: string | null = null
  while (tokens.length > 1) {
    const last = tokens[tokens.length - 1]
    const number = last.match(new RegExp(`^(\\d{1,2})\\s*${WORDS}?$`, 'i'))
    if (number && count === null && +number[1] >= 1 && +number[1] <= MAX_PARTY) { count = +number[1]; tokens.pop(); continue }
    if (phone === null && /^\+?[\d\s()\-]{8,}$/.test(last) && last.replace(/\D/g, '').length >= 8) { phone = last; tokens.pop(); continue }
    break
  }

  let name = tokens.join(', ')
  // "Juan x2", "Juan (2)", "Juan - 2 personas", "Familia Gómez 4"
  if (count === null) {
    const tail = name.match(new RegExp(`^(.*?\\S)(?:\\s+x\\s*|\\s*[-–—:(×]\\s*|\\s+)(\\d{1,2})\\s*${WORDS}?\\)?$`, 'i'))
    if (tail && +tail[2] >= 1 && +tail[2] <= MAX_PARTY) { name = tail[1].trim(); count = +tail[2] }
  }
  name = name.slice(0, 120).trim()
  return name ? { name, phone: phone ? phone.slice(0, 40) : null, invited_count: count } : null
}

export function parseGuestList(text: string): ParsedGuest[] {
  return text.split(/\r?\n/).map(parseGuestLine).filter((guest): guest is ParsedGuest => guest !== null)
}
