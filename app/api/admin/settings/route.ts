import { requireAdmin } from '@/lib/auth/admin'
import { db } from '@/lib/db'
import { PLANS } from '@/lib/catalog'
import { revalidatePath } from 'next/cache'
export async function POST(req: Request) {
  const denied = await requireAdmin()
  if (denied) return denied
  const body = await req.json().catch(() => null)
  if (!body || !PLANS.every(p => Number.isFinite(Number(body[p.id])) && Number(body[p.id]) > 0 && Number(body[p.id]) < 1e9) ||
    !['holder','bank','alias','cbu'].every(key => typeof body[key] === 'string' && body[key].length <= 160) ||
    !body.holder.trim() || !(body.alias.trim() || /^\d{22}$/.test(body.cbu))) return Response.json({ error: 'Completá los tres precios, titular y alias o CBU/CVU válido.' }, { status: 400 })
  // WhatsApp de consultas: opcional; con código de país, se guardan solo los dígitos. Si no se envía, no cambia.
  const contact = typeof body.contact_whatsapp === 'string' ? body.contact_whatsapp.replace(/\D/g, '') : null
  if (contact && !/^\d{10,15}$/.test(contact)) return Response.json({ error: 'El WhatsApp de contacto debe tener entre 10 y 15 dígitos, con código de país (por ejemplo, 5491123456789).' }, { status: 400 })
  await db.begin(async sql => {
    for (const plan of PLANS) await sql`UPDATE plans SET price = ${Number(body[plan.id])} WHERE id = ${plan.id}`
    await sql`UPDATE business_settings SET holder = ${body.holder.trim()}, bank = ${body.bank.trim()}, alias = ${body.alias.trim()}, cbu = ${body.cbu.trim()} WHERE id = true`
    if (contact !== null) await sql`UPDATE business_settings SET contact_whatsapp = ${contact} WHERE id = true`
  })
  // La landing muestra los precios y el WhatsApp: se vuelve a generar apenas se guardan.
  revalidatePath('/')
  return Response.json({ ok: true })
}
