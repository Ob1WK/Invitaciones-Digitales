'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import styles from '../../admin.module.css'

export default function MarkTemplateReady({ clientId }: { clientId: string }) {
  const router = useRouter()
  const [loading, setLoading] = useState(false)

  async function handleClick() {
    setLoading(true)
    await fetch(`/api/admin/clients/${clientId}/template`, { method: 'PATCH' })
    router.refresh()
  }

  return (
    <button className={styles.btnSmallGreen} onClick={handleClick} disabled={loading}>
      {loading ? 'Guardando...' : 'Marcar como lista ✓'}
    </button>
  )
}
