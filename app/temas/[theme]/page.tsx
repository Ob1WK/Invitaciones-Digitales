import { notFound } from 'next/navigation'
import Link from 'next/link'
import { OPENINGS, THEMES } from '@/lib/catalog'
import Invitation from '@/app/inv/Invitation'
export default async function Page({ params, searchParams }: { params: Promise<{ theme: string }>; searchParams: Promise<{ apertura?: string }> }) {
  const [{ theme }, query] = await Promise.all([params, searchParams])
  if (!THEMES.some(t => t.id === theme)) notFound()
  const opening = OPENINGS.some(item => item.id === query.apertura) ? query.apertura! : 'envelope'
  return <><nav style={{ padding:16, background:'#fff', color:'#292929', display:'flex', gap:24 }}><Link href="/dashboard">← Volver a elegir</Link><span>Ejemplo de diseño · no envía respuestas</span></nav>
    <Invitation preview event={{ slug:'ejemplo', event_name:'Sofía & Juan', event_date:'2027-11-07', venue:'Un lugar especial para celebrar juntos', template_id:theme, primary_color:null, secondary_color:null, plan_id:'full',
      content:{ opening_style:opening, headline:'NOS CASAMOS', message:'Queremos compartir este momento con vos.', time:'18:00', itinerary:'18:00 · Bienvenida\n18:30 · Ceremonia\n20:00 · Cena y fiesta', dress_code:'Elegante y cómodo. Vení con ganas de celebrar.', bank_alias:'EJEMPLO.NO.TRANSFERIR' } }} /></>
}
