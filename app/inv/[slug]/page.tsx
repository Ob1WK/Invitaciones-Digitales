import { db } from '@/lib/db'
import { notFound } from 'next/navigation'
import Invitation from '../Invitation'
import type { InvitationData } from '@/lib/invitation'
export const dynamic = 'force-dynamic'
export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const [event] = await db<InvitationData[]>`
    SELECT e.slug, e.event_name, e.event_date::text, e.venue, e.template_id, e.primary_color, e.secondary_color, e.content, a.plan_id
    FROM events e JOIN accounts a ON a.id = e.client_id
    WHERE e.slug = ${slug} AND e.is_active = true AND a.is_active = true AND a.payment_status = 'approved'
  `
  if (!event) notFound()
  return <Invitation event={event} />
}
