import { db } from '@/lib/db'
import { GUEST_ID } from '@/lib/guests'

// Archivos públicos de una invitación. El identificador es aleatorio y el contenido nunca cambia: se cachea un año.
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  if (!GUEST_ID.test(id)) return new Response('No encontrado', { status: 404 })
  const [row] = await db<{ content_type: string; data: Buffer }[]>`
    SELECT m.content_type, m.data FROM event_media m
    JOIN events e ON e.id = m.event_id JOIN accounts a ON a.id = e.client_id
    WHERE m.id = ${id} AND a.is_active = true`
  if (!row) return new Response('No encontrado', { status: 404 })
  return new Response(new Uint8Array(row.data), {
    headers: {
      'Content-Type': row.content_type,
      'Content-Length': String(row.data.length),
      'Cache-Control': 'public, max-age=31536000, immutable',
      'X-Content-Type-Options': 'nosniff',
      'Content-Security-Policy': "default-src 'none'; sandbox",
    },
  })
}
