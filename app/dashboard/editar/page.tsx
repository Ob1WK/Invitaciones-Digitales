import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { getSession } from '@/lib/auth/session'
import { getEventForClient } from '@/lib/data'
import Editor from './Editor'

export const metadata: Metadata = { title: 'Editar invitación' }

export default async function Page() {
  const user = await getSession()
  if (!user || user.role !== 'client') redirect('/login')
  if (user.payment_status !== 'approved') redirect('/dashboard')
  const event = await getEventForClient(user.userId)
  if (!event) redirect('/dashboard')
  return <Editor event={JSON.parse(JSON.stringify(event))} plan={user.plan_id!} />
}
