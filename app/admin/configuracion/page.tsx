import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { getCatalog } from '@/lib/checkout'
import { requireAdmin } from '@/lib/auth/admin'
import Settings from './Settings'

export const metadata: Metadata = { title: 'Precios y cobros' }

export default async function Page() {
  if (await requireAdmin()) redirect('/login')
  return <Settings catalog={await getCatalog()} />
}
