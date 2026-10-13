import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { OPENINGS, THEMES } from '@/lib/catalog'
import { getSession } from '@/lib/auth/session'
import Invitation from '@/app/inv/Invitation'
import ThemeToolbar from './ThemeToolbar'

type Props = { params: Promise<{ theme: string }>; searchParams: Promise<{ apertura?: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { theme: id } = await params
  const theme = THEMES.find(t => t.id === id)
  return theme ? { title: `Diseño ${theme.name}`, description: `${theme.detail}. Mirá cómo se ve una invitación con este estilo.` } : {}
}

export default async function Page({ params, searchParams }: Props) {
  const [{ theme }, query, session] = await Promise.all([params, searchParams, getSession()])
  if (!THEMES.some(t => t.id === theme)) notFound()
  const opening = OPENINGS.some(item => item.id === query.apertura) ? query.apertura! : 'envelope'
  const client = session?.role === 'client'
  const choosing = client && session.payment_status === 'draft'

  return <>
    <ThemeToolbar
      theme={theme}
      opening={opening}
      back={client ? { href: '/dashboard', label: 'Volver a mi panel' } : { href: '/#plantillas', label: 'Ver todos los diseños' }}
      cta={client ? { href: '/dashboard', label: choosing ? 'Elegir este diseño' : 'Ir a mi panel', short: choosing ? 'Elegir' : 'Panel' } : { href: '/registro', label: 'Crear mi invitación', short: 'Crear' }}
    />
    <Invitation key={`${theme}-${opening}`} preview event={{ slug: 'ejemplo', event_name: 'Sofía & Juan', event_date: '2027-11-07', venue: 'Un lugar especial para celebrar juntos', template_id: theme, primary_color: null, secondary_color: null, plan_id: 'full',
      content: { opening_style: opening, headline: 'NOS CASAMOS', message: 'Queremos compartir este momento con vos.', time: '18:00', itinerary: '18:00 · Bienvenida\n18:30 · Ceremonia\n20:00 · Cena y fiesta', dress_code: 'Elegante y cómodo. Vení con ganas de celebrar.', bank_alias: 'EJEMPLO.NO.TRANSFERIR' } }} />
  </>
}
