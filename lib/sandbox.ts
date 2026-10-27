import { randomUUID } from 'node:crypto'
import { db } from './db'
import { getSession } from './auth/session'
import { ensureEventIn } from './data'
import { refreshInvitation } from './invitation-cache'
import { PLANS } from './catalog'

// Sandbox: cada administrador tiene una cuenta de cliente de prueba para recorrer todo el flujo (pedido, cupones, pago, editor,
// invitados y regalos). No figura en las listas ni en las estadísticas, no gasta usos de cupones y no manda avisos ni emails.

export const SANDBOX_DOMAIN = 'sandbox.invalid'

export type SandboxContext =
  | { kind: 'admin'; adminId: string }
  | { kind: 'sandbox'; adminId: string; sandboxId: string }

// Quién llama: el administrador desde su panel, o el administrador que está dentro del sandbox.
export async function sandboxContext(): Promise<SandboxContext | null> {
  const session = await getSession()
  if (!session) return null
  if (session.role === 'admin') return { kind: 'admin', adminId: session.userId }
  if (session.role === 'client' && session.adminId) return { kind: 'sandbox', adminId: session.adminId, sandboxId: session.userId }
  return null
}

export async function ensureSandbox(adminId: string) {
  const find = () => db<{ id: string; email: string }[]>`SELECT id, email FROM accounts WHERE sandbox_owner = ${adminId} LIMIT 1`
  const [existing] = await find()
  if (existing) return existing
  const email = `sandbox-${adminId.slice(0, 8)}@${SANDBOX_DOMAIN}`
  // Contraseña aleatoria que nadie conoce: a esta cuenta solo se entra desde el panel del administrador.
  await db`
    INSERT INTO accounts (email, password_hash, role, full_name, is_sandbox, sandbox_owner, email_verified_at, terms_accepted_at)
    VALUES (${email}, crypt(${randomUUID() + randomUUID()}, gen_salt('bf', 10)), 'client', 'Sandbox (cuenta de prueba)', true, ${adminId}, now(), now())
    ON CONFLICT DO NOTHING`
  const [created] = await find()
  return created
}

export async function getSandboxId(context: SandboxContext) {
  return context.kind === 'sandbox' ? context.sandboxId : (await ensureSandbox(context.adminId)).id
}

// Vuelve la cuenta de prueba al estado de recién registrada: sin pedido, sin invitación, invitados ni regalos.
export async function resetSandbox(sandboxId: string) {
  const slugs = await db.begin(async sql => {
    const rows = await sql<{ slug: string }[]>`SELECT slug FROM events WHERE client_id = ${sandboxId}`
    // Invitados, regalos y archivos se eliminan en cascada con el evento.
    await sql`DELETE FROM events WHERE client_id = ${sandboxId}`
    await sql`UPDATE accounts SET payment_status = 'draft', plan_id = NULL, quoted_price = NULL, list_price = NULL,
      coupon_id = NULL, coupon_code = NULL, discount_amount = NULL, payment_origin = NULL, payment_reference = NULL,
      payment_reported_at = NULL, approved_at = NULL, approved_by = NULL,
      upgrade_plan_id = NULL, upgrade_price = NULL, upgrade_requested_at = NULL, upgrade_reference = NULL, upgrade_reported_at = NULL
      WHERE id = ${sandboxId} AND is_sandbox`
    return rows.map(row => row.slug)
  })
  refreshInvitation(...slugs)
}

// Simula la aprobación del administrador sin pasar por la lista de clientes. En borrador hace falta indicar el plan.
export async function approveSandbox(sandboxId: string, adminId: string, planId?: string) {
  if (planId !== undefined && !PLANS.some(plan => plan.id === planId)) throw new Error('Elegí un plan válido.')
  const slugs = await db.begin(async sql => {
    const [account] = await sql<{ plan_id: string | null }[]>`SELECT plan_id FROM accounts WHERE id = ${sandboxId} AND is_sandbox FOR UPDATE`
    const plan = planId ?? account?.plan_id
    if (!account || !plan) throw new Error('Elegí un plan para habilitar la cuenta de prueba.')
    if (plan !== account.plan_id) {
      const [row] = await sql<{ price: string | null }[]>`SELECT price FROM plans WHERE id = ${plan}`
      await sql`UPDATE accounts SET plan_id = ${plan}, list_price = ${row?.price ?? null}, quoted_price = ${row?.price ?? null},
        coupon_id = NULL, coupon_code = NULL, discount_amount = NULL WHERE id = ${sandboxId}`
    }
    await sql`UPDATE accounts SET payment_status = 'approved', payment_origin = COALESCE(payment_origin, 'transfer'), approved_at = now(), approved_by = ${adminId}::uuid
      WHERE id = ${sandboxId}`
    await ensureEventIn(sql, sandboxId)
    await sql`UPDATE events SET event_type = ${plan === 'full' ? 'both' : 'invitation'} WHERE client_id = ${sandboxId}`
    return (await sql<{ slug: string }[]>`SELECT slug FROM events WHERE client_id = ${sandboxId}`).map(row => row.slug)
  })
  refreshInvitation(...slugs)
}

export async function suspendSandbox(sandboxId: string) {
  const slugs = await db.begin(async sql => {
    await sql`UPDATE accounts SET payment_status = 'suspended' WHERE id = ${sandboxId} AND is_sandbox AND plan_id IS NOT NULL`
    return (await sql<{ slug: string }[]>`SELECT slug FROM events WHERE client_id = ${sandboxId}`).map(row => row.slug)
  })
  refreshInvitation(...slugs)
}
