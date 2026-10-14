import { NextResponse } from 'next/server'
import { requireClient } from '@/lib/auth/client'
import { db } from '@/lib/db'
import { allow, TOO_MANY } from '@/lib/rate-limit'
import { ensureEvent } from '@/lib/data'
import { MEDIA_LIMITS, MEDIA_MAX_FILES, MEDIA_MAX_TOTAL, sniffType, type MediaKind } from '@/lib/media'

// Subida directa: el cuerpo es el archivo. Vercel admite hasta 4,5 MB por petición; las fotos se reducen en el navegador antes de enviarlas.
export async function POST(req: Request) {
  const auth = await requireClient('editor')
  if (auth.response) return auth.response
  const kind = new URL(req.url).searchParams.get('kind') as MediaKind | null
  if (!kind || !(kind in MEDIA_LIMITS)) return NextResponse.json({ error: 'Tipo de archivo inválido.' }, { status: 400 })
  if (!await allow(`media:${auth.session.userId}`, 60, 3600)) return NextResponse.json(TOO_MANY, { status: 429 })

  const limit = MEDIA_LIMITS[kind]
  const declared = Number(req.headers.get('content-length') ?? 0)
  if (declared > limit.bytes) return NextResponse.json({ error: `El archivo pesa demasiado. El máximo es ${(limit.bytes / 1_000_000).toFixed(1).replace('.', ',')} MB.` }, { status: 413 })
  const buffer = new Uint8Array(await req.arrayBuffer())
  if (buffer.length === 0) return NextResponse.json({ error: 'El archivo está vacío.' }, { status: 400 })
  if (buffer.length > limit.bytes) return NextResponse.json({ error: `El archivo pesa demasiado. El máximo es ${(limit.bytes / 1_000_000).toFixed(1).replace('.', ',')} MB.` }, { status: 413 })
  const type = sniffType(buffer)
  if (!type || !(limit.types as readonly string[]).includes(type)) {
    return NextResponse.json({ error: kind === 'audio' ? 'Subí un archivo MP3 o M4A.' : 'Subí una imagen JPG, PNG o WebP.' }, { status: 415 })
  }

  await ensureEvent(auth.session.userId)
  const [event] = await db<{ id: string }[]>`SELECT id FROM events WHERE client_id = ${auth.session.userId} ORDER BY created_at LIMIT 1`
  if (!event) return NextResponse.json({ error: 'No se encontró tu evento.' }, { status: 404 })
  const [usage] = await db<{ files: number; total: string }[]>`SELECT count(*)::int AS files, COALESCE(sum(bytes), 0)::text AS total FROM event_media WHERE event_id = ${event.id}`
  if (usage.files >= MEDIA_MAX_FILES || Number(usage.total) + buffer.length > MEDIA_MAX_TOTAL) {
    return NextResponse.json({ error: 'Llegaste al límite de archivos de tu invitación. Quitá alguno que no uses.' }, { status: 409 })
  }
  const [row] = await db<{ id: string }[]>`
    INSERT INTO event_media(event_id, kind, content_type, bytes, data) VALUES (${event.id}, ${kind}, ${type}, ${buffer.length}, ${Buffer.from(buffer)}) RETURNING id`
  return NextResponse.json({ url: `/api/media/${row.id}` }, { status: 201 })
}
