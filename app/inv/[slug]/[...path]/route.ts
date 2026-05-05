// @ts-nocheck
import { createAdminClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'

// Mapa de extensiones a content-types
const MIME: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.htm':  'text/html; charset=utf-8',
  '.css':  'text/css; charset=utf-8',
  '.js':   'application/javascript; charset=utf-8',
  '.json': 'application/json',
  '.png':  'image/png',
  '.jpg':  'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif':  'image/gif',
  '.svg':  'image/svg+xml',
  '.webp': 'image/webp',
  '.ico':  'image/x-icon',
  '.woff': 'font/woff',
  '.woff2':'font/woff2',
  '.ttf':  'font/ttf',
  '.mp4':  'video/mp4',
  '.webm': 'video/webm',
}

function getMime(filename: string): string {
  const ext = '.' + filename.split('.').pop()?.toLowerCase()
  return MIME[ext] || 'application/octet-stream'
}

// Sirve archivos estáticos (CSS, JS, imágenes) de la invitación
export async function GET(
  req: Request,
  { params }: { params: Promise<{ slug: string; path: string[] }> }
) {
  const { slug, path } = await params
  const filePath = `${slug}/${path.join('/')}`
  const supabase = createAdminClient()

  const { data, error } = await supabase.storage
    .from('invitaciones')
    .download(filePath)

  if (error || !data) {
    return new NextResponse('Archivo no encontrado', { status: 404 })
  }

  const contentType = getMime(filePath)
  const buffer = await data.arrayBuffer()

  return new NextResponse(buffer, {
    headers: {
      'Content-Type': contentType,
      'Cache-Control': 'public, max-age=3600',
    },
  })
}
