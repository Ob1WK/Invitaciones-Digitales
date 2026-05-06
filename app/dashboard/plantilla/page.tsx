import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import styles from '../dashboard.module.css'
import TemplateSelector from './TemplateSelector'

export default async function PlantillaPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: event } = await supabase
    .from('events')
    .select('template_id, primary_color, secondary_color, template_status')
    .eq('client_id', user.id)
    .single()

  return (
    <div className={styles.page}>
      <div className={styles.pageHeader}>
        <div>
          <h1 className={styles.pageTitle}>Tu plantilla</h1>
          <p className={styles.pageSubtitle}>Elegí el diseño de tu invitación digital</p>
        </div>
      </div>
      <TemplateSelector
        currentTemplateId={event?.template_id ?? null}
        currentPrimary={event?.primary_color ?? '#c9a876'}
        currentSecondary={event?.secondary_color ?? '#9a7070'}
        currentStatus={event?.template_status ?? null}
      />
    </div>
  )
}
