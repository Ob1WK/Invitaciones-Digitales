import { NextResponse } from 'next/server'
import { requireAdmin } from '@/lib/auth/admin'

export async function POST() {
  const denied = await requireAdmin()
  if (denied) return denied
  return NextResponse.json(
    { error: 'El acceso ahora se administra con la contraseña definida al crear el cliente.' },
    { status: 410 },
  )
}
