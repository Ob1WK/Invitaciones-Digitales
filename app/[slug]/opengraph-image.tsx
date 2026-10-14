import { ImageResponse } from 'next/og'
import { THEMES } from '@/lib/catalog'
import { db } from '@/lib/db'
import { MEDIA_URL } from '@/lib/media'
import { getInvitation } from '@/lib/public-invitation'
import { SITE_NAME } from '@/lib/site'

export const alt = 'Invitación digital'
export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'

const CAP = 2_500_000

// Foto de portada como data URI: Satori solo lee JPG/PNG y una imagen remota rota no debe romper la vista previa.
async function loadPhoto(url: string | undefined): Promise<string | null> {
  if (!url) return null
  try {
    let type = ''
    let bytes: Uint8Array | null = null
    if (MEDIA_URL.test(url)) {
      const [row] = await db<{ content_type: string; data: Buffer }[]>`SELECT content_type, data FROM event_media WHERE id = ${url.split('/').pop()!}`
      if (row) { type = row.content_type; bytes = new Uint8Array(row.data) }
    } else if (/^https?:\/\//i.test(url)) {
      const res = await fetch(url, { signal: AbortSignal.timeout(4000) })
      type = (res.headers.get('content-type') ?? '').split(';')[0]
      const buffer = new Uint8Array(await res.arrayBuffer())
      if (res.ok) bytes = buffer
    }
    if (!bytes || bytes.length > CAP || !['image/jpeg', 'image/png'].includes(type)) return null
    return `data:${type};base64,${Buffer.from(bytes).toString('base64')}`
  } catch { return null }
}

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const event = await getInvitation((await params).slug)
  const theme = THEMES.find(item => item.id === event?.template_id) ?? THEMES[2]
  const accent = event?.primary_color || theme.color
  const name = event?.event_name ?? SITE_NAME
  const headline = event?.content?.headline?.trim() || ''
  const date = event?.event_date
    ? new Date(event.event_date.slice(0, 10) + 'T12:00:00-03:00').toLocaleDateString('es-AR', { timeZone: 'America/Argentina/Buenos_Aires', day: 'numeric', month: 'long', year: 'numeric' })
    : ''
  const where = event?.venue?.trim() ?? ''
  const photo = await loadPhoto(event?.content?.photo_url)
  const ink = photo ? '#ffffff' : theme.ink

  return new ImageResponse((
    <div style={{ width: '100%', height: '100%', display: 'flex', position: 'relative', background: theme.background, color: ink, fontFamily: 'serif' }}>
      {photo && <img src={photo} alt="" width={1200} height={630} style={{ position: 'absolute', inset: 0, width: 1200, height: 630, objectFit: 'cover' }} />}
      {photo && <div style={{ position: 'absolute', inset: 0, display: 'flex', background: 'linear-gradient(180deg, rgba(0,0,0,.15) 0%, rgba(0,0,0,.72) 100%)' }} />}
      <div style={{ position: 'absolute', inset: 28, display: 'flex', border: `2px solid ${accent}`, borderRadius: 4, opacity: 0.85 }} />
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: photo ? 'flex-end' : 'center', width: '100%', padding: '70px 90px', textAlign: 'center', position: 'relative' }}>
        <div style={{ display: 'flex', fontSize: 54, color: accent, marginBottom: 14 }}>{theme.symbol}</div>
        {headline && <div style={{ display: 'flex', fontSize: 26, letterSpacing: 8, textTransform: 'uppercase', marginBottom: 16, color: photo ? '#f1e6cf' : accent }}>{headline.slice(0, 40)}</div>}
        <div style={{ display: 'flex', fontSize: name.length > 28 ? 70 : 96, lineHeight: 1.05, fontWeight: 700, justifyContent: 'center' }}>{name.slice(0, 60)}</div>
        {(date || where) && <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', marginTop: 26, fontSize: 32, gap: 6, opacity: 0.95 }}>
          {date && <span>{date}</span>}
          {where && <span style={{ fontSize: 26, opacity: 0.85 }}>{where.slice(0, 70)}</span>}
        </div>}
      </div>
    </div>
  ), { ...size })
}
