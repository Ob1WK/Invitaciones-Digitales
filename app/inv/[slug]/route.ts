// @ts-nocheck
import { createAdminClient } from '@/lib/supabase/server'

export async function GET(
  req: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params
  const supabase = createAdminClient()

  const { data, error } = await supabase.storage
    .from('invitaciones')
    .download(`${slug}/index.html`)

  if (error || !data) {
    return new Response('Invitación no encontrada', { status: 404 })
  }

  const buffer = await data.arrayBuffer()

  return new Response(buffer, {
    status: 200,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  })
}
