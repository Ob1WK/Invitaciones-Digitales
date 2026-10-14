import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { OPENINGS, THEMES } from '@/lib/catalog'
import { getSession } from '@/lib/auth/session'
import { pageSeo, themeSeo } from '@/lib/site'
import { DEFAULT_SAMPLE, SAMPLES } from '@/lib/samples'
import Invitation from '@/app/inv/Invitation'
import ThemeToolbar from './ThemeToolbar'

type Props = { params: Promise<{ theme: string }>; searchParams: Promise<{ apertura?: string; ocasion?: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { theme: id } = await params
  const seo = themeSeo(id)
  // Las variantes ?apertura=... son la misma página: se indexa una sola URL.
  return seo ? pageSeo({ ...seo, path: `/temas/${id}` }) : {}
}

export default async function Page({ params, searchParams }: Props) {
  const [{ theme }, query, session] = await Promise.all([params, searchParams, getSession()])
  if (!THEMES.some(t => t.id === theme)) notFound()
  const opening = OPENINGS.some(item => item.id === query.apertura) ? query.apertura! : 'envelope'
  const occasion = query.ocasion && Object.hasOwn(SAMPLES, query.ocasion) ? query.ocasion : DEFAULT_SAMPLE
  const sample = SAMPLES[occasion]
  const client = session?.role === 'client'
  const choosing = client && session.payment_status === 'draft'

  const seo = themeSeo(theme)

  return <>
    <h1 className="sr-only">{seo?.title}: ejemplo para {sample.label}, con apertura animada y confirmación de asistencia</h1>
    <ThemeToolbar
      theme={theme}
      opening={opening}
      occasion={occasion}
      back={client ? { href: '/dashboard', label: 'Volver a mi panel' } : { href: '/#plantillas', label: 'Ver todos los diseños' }}
      cta={client ? { href: choosing ? `/dashboard/editar?tema=${theme}&apertura=${opening}` : '/dashboard', label: choosing ? 'Usar este diseño' : 'Ir a mi panel', short: choosing ? 'Usar' : 'Panel' } : { href: '/registro', label: 'Crear mi invitación', short: 'Crear' }}
    />
    <Invitation key={`${theme}-${opening}-${occasion}`} preview event={{
      slug: 'ejemplo', event_name: sample.event_name, event_date: sample.event_date, venue: sample.venue,
      template_id: theme, primary_color: null, secondary_color: null, plan_id: sample.plan_id,
      content: { ...sample.content, opening_style: opening },
    }} />
  </>
}
