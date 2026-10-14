import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { getSession } from '@/lib/auth/session'
import { ensureEvent, loadEventForClient } from '@/lib/data'
import { OPENINGS, THEMES } from '@/lib/catalog'
import Editor from './Editor'

export const metadata: Metadata = { title: 'Editar invitación' }

export default async function Page({ searchParams }: { searchParams: Promise<{ tema?: string; apertura?: string }> }) {
  const [user, query] = await Promise.all([getSession(), searchParams])
  if (!user || user.role !== 'client') redirect('/login')
  if (user.payment_status === 'suspended') redirect('/dashboard')
  // Se puede armar la invitación desde el primer ingreso, antes de elegir plan y pagar.
  await ensureEvent(user.userId)
  const event = await loadEventForClient(user.userId)
  if (!event) redirect('/dashboard')
  // Viene de la galería de diseños (?tema=…&apertura=…): se aplica como punto de partida.
  const preset = {
    theme: THEMES.some(item => item.id === query.tema) ? query.tema : undefined,
    opening: OPENINGS.some(item => item.id === query.apertura) ? query.apertura : undefined,
  }
  return <Editor event={JSON.parse(JSON.stringify(event))} plan={user.plan_id ?? 'full'} status={user.payment_status} preset={preset} />
}
