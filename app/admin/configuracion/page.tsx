import { getCatalog } from '@/lib/checkout'
import Settings from './Settings'
import { requireAdmin } from '@/lib/auth/admin'
import { redirect } from 'next/navigation'
export default async function Page() {
  if (await requireAdmin()) redirect('/login')
  return <Settings catalog={await getCatalog()} />
}
