// @ts-nocheck
import { createAdminClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'

// Sirve el index.html de la invitación desde Supabase Storage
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
    return new NextResponse('Invitación no encontrada', { status: 404 })
  }

  const html = await data.text()

  return new NextResponse(html, {
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
    },
  })
}
