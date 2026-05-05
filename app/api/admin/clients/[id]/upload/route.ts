// @ts-nocheck
import { createAdminClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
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
      // El path será: slug/nombre_del_archivo
      const filePath = `${slug}/${file.name}`
      
      const { error } = await supabase.storage
        .from('invitaciones')
        .upload(filePath, file, {
          upsert: true, // Si ya existe, lo pisa (para correcciones)
          contentType: file.type
        })
        
      if (error) throw error
      return filePath
    })

    await Promise.all(uploadPromises)

    return NextResponse.json({ ok: true, count: files.length })
  } catch (err: any) {
    console.error('Error en upload:', err)
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}
