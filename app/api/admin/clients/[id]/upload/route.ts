import { createAdminClient } from '@/lib/supabase/server'
import { requireAdmin } from '@/lib/auth/admin'
import { NextResponse } from 'next/server'

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const denied = await requireAdmin()
  if (denied) return denied

  const supabase = createAdminClient()
  const { id } = await params
  
  try {
    const formData = await req.formData()
    const files = formData.getAll('files') as File[]
    
    // 1. Obtener el slug del cliente para saber la carpeta
    const { data: event, error: eventError } = await supabase
      .from('events')
      .select('slug')
      .eq('client_id', id)
      .single()
      
    if (eventError || !event) throw new Error('No se encontró el evento del cliente')
    
    const slug = event.slug

    // 2. Subir cada archivo al bucket 'invitaciones'
    const uploadPromises = files.map(async (file) => {
      const filePath = `${slug}/${file.name}`
      
      // Mapeo manual de content-type para asegurar renderizado
      let contentType = file.type
      const name = file.name.toLowerCase()
      
      if (name.endsWith('.html') || name.endsWith('.htm')) {
        contentType = 'text/html'
      } else if (name.endsWith('.css')) {
        contentType = 'text/css'
      } else if (name.endsWith('.js')) {
        contentType = 'application/javascript'
      } else if (name.endsWith('.png')) {
        contentType = 'image/png'
      } else if (name.endsWith('.jpg') || name.endsWith('.jpeg')) {
        contentType = 'image/jpeg'
      }

      console.log(`Subiendo ${file.name} como ${contentType}`)
      
      const { error } = await supabase.storage
        .from('invitaciones')
        .upload(filePath, file, {
          upsert: true,
          contentType: contentType
        })
        
      if (error) throw error
      return filePath
    })

    await Promise.all(uploadPromises)

    return NextResponse.json({ ok: true, count: files.length })
  } catch (err: unknown) {
    console.error('Error en upload:', err)
    const message = err instanceof Error ? err.message : 'No se pudieron subir los archivos'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
