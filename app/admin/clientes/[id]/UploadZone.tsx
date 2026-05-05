'use client'

import { useState } from 'react'
import styles from '../../admin.module.css'

export default function UploadZone({ clientId }: { clientId: string }) {
  const [uploading, setUploading] = useState(false)
  const [status, setStatus] = useState<string | null>(null)

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const files = e.target.files
    if (!files || files.length === 0) return

    setUploading(true)
    setStatus('Subiendo archivos...')

    const formData = new FormData()
    for (let i = 0; i < files.length; i++) {
      formData.append('files', files[i])
    }

    try {
      const res = await fetch(`/api/admin/clients/${clientId}/upload`, {
        method: 'POST',
        body: formData,
      })

      if (!res.ok) throw new Error('Error al subir archivos')
      
      const data = await res.json()
      setStatus(`¡Éxito! Se subieron ${data.count} archivos.`)
    } catch (err) {
      console.error(err)
      setStatus('Error al subir los archivos. Revisá el bucket de Supabase.')
    } finally {
      setUploading(false)
    }
  }

  return (
    <div className={styles.uploadContainer}>
      <label className={styles.dropzone}>
        <input 
          type="file" 
          multiple 
          onChange={handleFileChange} 
          className={styles.fileInput} 
          disabled={uploading}
        />
        <div className={styles.dropzoneContent}>
          <span className={styles.dropzoneIcon}>📁</span>
          <p className={styles.dropzoneText}>
            {uploading ? 'Subiendo...' : 'Hacé click para seleccionar archivos'}
          </p>
          <small className={styles.dropzoneSub}>Podés seleccionar varios archivos a la vez</small>
        </div>
      </label>
      {status && <p className={styles.uploadStatus}>{status}</p>}
    </div>
  )
}
