import { after } from 'next/server'
import { requireAdmin } from '@/lib/auth/admin'
import { db } from '@/lib/db'
import { PLANS } from '@/lib/catalog'
import { emails } from '@/lib/email'
import { refreshInvitation } from '@/lib/invitation-cache'

// El administrador verificó la diferencia (approve) o descarta la mejora (reject).
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const denied = await requireAdmin()
  if (denied) return denied
  const { id } = await params
  const body = await req.json().catch(() => null)
  if (body?.action !== 'approve' && body?.action !== 'reject') return Response.json({ error: 'Acción inválida.' }, { status: 400 })

  if (body.action === 'reject') {
    const rows = await db`
      UPDATE accounts SET upgrade_plan_id = NULL, upgrade_price = NULL, upgrade_requested_at = NULL, upgrade_reference = NULL, upgrade_reported_at = NULL
      WHERE id = ${id} AND role = 'client' AND upgrade_plan_id IS NOT NULL RETURNING id`
    if (!rows.length) return Response.json({ error: 'No hay una mejora pendiente.' }, { status: 409 })
    return Response.json({ ok: true })
  }

  const approved = await db.begin(async sql => {
    const [account] = await sql<{ email: string; full_name: string | null; upgrade_plan_id: string | null; upgrade_price: string | null; quoted_price: string | null }[]>`
      SELECT email, full_name, upgrade_plan_id, upgrade_price, quoted_price FROM accounts WHERE id = ${id} AND role = 'client' FOR UPDATE`
    if (!account?.upgrade_plan_id || !account.upgrade_price) return null
    await sql`UPDATE accounts SET plan_id = ${account.upgrade_plan_id}, quoted_price = ${String(Number(account.quoted_price ?? 0) + Number(account.upgrade_price))},
      upgrade_plan_id = NULL, upgrade_price = NULL, upgrade_requested_at = NULL, upgrade_reference = NULL, upgrade_reported_at = NULL WHERE id = ${id}`
    // La lista de regalos aparece en el panel solo si el evento incluye ese tipo.
    await sql`UPDATE events SET event_type = ${account.upgrade_plan_id === 'full' ? 'both' : 'invitation'} WHERE client_id = ${id}`
    const slugs = await sql<{ slug: string }[]>`SELECT slug FROM events WHERE client_id = ${id}`
    return { account, slugs: slugs.map(row => row.slug) }
  })
  if (!approved) return Response.json({ error: 'No hay una mejora pendiente.' }, { status: 409 })
  // El plan cambia cómo se confirma la asistencia: la invitación pública se actualiza en el acto.
  refreshInvitation(...approved.slugs)
  const planName = PLANS.find(item => item.id === approved.account.upgrade_plan_id)?.name ?? ''
  after(async () => {
    try { await emails.upgradeApproved(approved.account.email, approved.account.full_name ?? '', planName) }
    catch (error) { console.error('No se pudo avisar la mejora', error) }
  })
  return Response.json({ ok: true })
}
