import { NextResponse } from 'next/server'
import { getSession } from './session'
import { hasFeature } from '@/lib/catalog'

// 'editor': armar la invitación desde que se crea la cuenta (borrador); solo una cuenta suspendida queda afuera.
export async function requireClient(feature: 'invitation' | 'guests' | 'gifts' | 'checkout' | 'editor' = 'invitation') {
  const session = await getSession()
  if (!session) return { response: NextResponse.json({ error: 'No autenticado' }, { status: 401 }) }
  if (session.role !== 'client') return { response: NextResponse.json({ error: 'Acceso denegado' }, { status: 403 }) }
  if (feature === 'editor') {
    if (session.payment_status === 'suspended') return { response: NextResponse.json({ error: 'Tu invitación está suspendida.' }, { status: 403 }) }
    return { session }
  }
  if (feature !== 'checkout' && (session.payment_status !== 'approved' || !hasFeature(session.plan_id, feature))) {
    return { response: NextResponse.json({ error: 'Tu invitación debe estar habilitada y tu plan debe incluir esta función.' }, { status: 403 }) }
  }
  return { session }
}
