import { db } from '@/lib/db'
import { startSession } from '@/lib/auth/session'
import { approveSandbox, ensureSandbox, getSandboxId, resetSandbox, sandboxContext, suspendSandbox } from '@/lib/sandbox'

// Sandbox del administrador. enter / reset / approve / suspend las usa el administrador (o él mismo dentro del sandbox); exit solo desde el sandbox.
export async function POST(req: Request) {
  const context = await sandboxContext()
  if (!context) return Response.json({ error: 'Acceso denegado' }, { status: 403 })
  const body = await req.json().catch(() => null)
  const action = body?.action

  try {
    if (action === 'enter') {
      if (context.kind !== 'admin') return Response.json({ error: 'Ya estás dentro del sandbox.' }, { status: 409 })
      const sandbox = await ensureSandbox(context.adminId)
      await startSession({ userId: sandbox.id, email: sandbox.email, role: 'client', adminId: context.adminId })
      return Response.json({ ok: true, destination: '/dashboard' })
    }

    if (action === 'exit') {
      if (context.kind !== 'sandbox') return Response.json({ error: 'No estás dentro del sandbox.' }, { status: 409 })
      const [admin] = await db<{ id: string; email: string }[]>`SELECT id, email FROM accounts WHERE id = ${context.adminId} AND role = 'admin' AND is_active = true`
      if (!admin) return Response.json({ error: 'No pudimos volver al administrador. Iniciá sesión de nuevo.' }, { status: 409 })
      await startSession({ userId: admin.id, email: admin.email, role: 'admin' })
      return Response.json({ ok: true, destination: '/admin/sandbox' })
    }

    if (action === 'reset') { await resetSandbox(await getSandboxId(context)); return Response.json({ ok: true }) }
    if (action === 'suspend') { await suspendSandbox(await getSandboxId(context)); return Response.json({ ok: true }) }
    if (action === 'approve') {
      await approveSandbox(await getSandboxId(context), context.adminId, typeof body.plan === 'string' ? body.plan : undefined)
      return Response.json({ ok: true })
    }
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : 'No pudimos completar la acción.' }, { status: 409 })
  }
  return Response.json({ error: 'Acción inválida.' }, { status: 400 })
}
