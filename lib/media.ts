// Archivos que sube el cliente (fotos y música). Se validan por su contenido, no por lo que declara el navegador.

export const MEDIA_URL = /^\/api\/media\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export const MEDIA_LIMITS = {
  photo: { bytes: 3_500_000, types: ['image/jpeg', 'image/png', 'image/webp'] },
  gift: { bytes: 2_000_000, types: ['image/jpeg', 'image/png', 'image/webp'] },
  audio: { bytes: 4_000_000, types: ['audio/mpeg', 'audio/mp4'] },
} as const
export type MediaKind = keyof typeof MEDIA_LIMITS

// Cantidad máxima de archivos por invitación y espacio total, para que una cuenta no llene la base.
export const MEDIA_MAX_FILES = 40
export const MEDIA_MAX_TOTAL = 40_000_000

// Detecta el tipo real mirando los primeros bytes.
export function sniffType(bytes: Uint8Array): string | null {
  const b = bytes
  if (b.length < 12) return null
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'image/jpeg'
  if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return 'image/png'
  if (b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46 && b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42 && b[11] === 0x50) return 'image/webp'
  if (b[0] === 0x49 && b[1] === 0x44 && b[2] === 0x33) return 'audio/mpeg' // ID3
  if (b[0] === 0xff && (b[1] & 0xe0) === 0xe0) return 'audio/mpeg' // MPEG frame
  if (b[4] === 0x66 && b[5] === 0x74 && b[6] === 0x79 && b[7] === 0x70) return 'audio/mp4' // ftyp: m4a
  return null
}
