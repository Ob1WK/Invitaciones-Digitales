import { NextResponse } from 'next/server'
import { getSession } from './session'

export async function requireAdmin() {
  const session = await getSession()

  if (!session) {
    return NextResponse.json({ error: 'No autenticado' }, { status: 401 })
  }

  if (session.role !== 'admin') {
    return NextResponse.json({ error: 'Acceso denegado' }, { status: 403 })
  }

  return null
}
