import { requireAdmin } from '@/lib/auth/admin'
export async function POST() {
  const denied = await requireAdmin()
  return denied ?? Response.json({ error: 'Las invitaciones se editan desde el panel del cliente.' }, { status: 410 })
}
