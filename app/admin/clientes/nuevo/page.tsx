'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { sendJson } from '@/lib/request'
import { toast } from '@/lib/toast'
import Icon from '@/components/ui/Icon'
import s from '@/components/panel/panel.module.css'

const slugify = (value: string) => value.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 80)

export default function NuevoClientePage() {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [slugEdited, setSlugEdited] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [form, setForm] = useState({
    email: '', full_name: '', password: '',
    event_name: '', event_type: 'both', event_date: '', venue: '', max_capacity: '',
    custom_url: '', slug: '',
  })

  const set = (k: keyof typeof form, v: string) => setForm(f => ({ ...f, [k]: v }))

  function handleEventName(v: string) {
    setForm(f => ({ ...f, event_name: v, slug: slugEdited ? f.slug : slugify(v) }))
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError('')
    try {
      await sendJson('/api/admin/clients', 'POST', form)
      toast(`Cuenta creada para ${form.email}.`, 'success')
      router.push('/admin/clientes')
      router.refresh()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al crear el cliente.')
      setLoading(false)
    }
  }

  return (
    <div className={s.page} style={{ width: 'min(860px, 100%)' }}>
      <Link href="/admin/clientes" className={s.backLink}><Icon name="arrowLeft" size={15} />Clientes</Link>
      <header className={s.pageHeader}>
        <div>
          <p className={s.eyebrow}>Alta manual</p>
          <h1 className={s.pageTitle}>Nuevo cliente</h1>
          <p className={s.pageSubtitle}>Creá una cuenta en nombre de un cliente. Compartile el email y la contraseña para que ingrese y elija su plan.</p>
        </div>
      </header>

      <form onSubmit={handleSubmit} className={s.form}>
        <section className={s.card}>
          <div className={s.cardHeader}><div><h2 className={s.cardTitle}>Acceso</h2></div><Icon name="user" size={20} className={s.navTrail} /></div>
          <div className={s.form}>
            <div className={s.fieldRow}>
              <label className={s.field}><span className={s.label}>Email</span>
                <input required type="email" autoComplete="off" className={s.input} value={form.email} onChange={e => set('email', e.target.value)} placeholder="cliente@email.com" />
              </label>
              <label className={s.field}><span className={s.label}>Nombre <em>· opcional</em></span>
                <input type="text" className={s.input} maxLength={120} value={form.full_name} onChange={e => set('full_name', e.target.value)} placeholder="Naza & Gaby" />
              </label>
            </div>
            <label className={s.field}><span className={s.label}>Contraseña inicial</span>
              <span className={s.inputGroup}>
                <Icon name="lock" size={16} />
                <input required minLength={8} maxLength={72} type={showPassword ? 'text' : 'password'} autoComplete="new-password" className={s.input} style={{ paddingRight: 48 }} value={form.password} onChange={e => set('password', e.target.value)} />
                <button type="button" className={s.iconBtn} style={{ position: 'absolute', right: 4, top: 4, border: 0 }} onClick={() => setShowPassword(v => !v)} aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}><Icon name={showPassword ? 'eyeOff' : 'eye'} size={16} /></button>
              </span>
              <span className={s.hint}>Mínimo 8 caracteres.</span>
            </label>
          </div>
        </section>

        <section className={s.card}>
          <div className={s.cardHeader}><div><h2 className={s.cardTitle}>Evento</h2><p className={s.cardDesc}>El cliente podrá completar y cambiar estos datos desde su editor.</p></div><Icon name="calendar" size={20} className={s.navTrail} /></div>
          <div className={s.form}>
            <div className={s.fieldRow}>
              <label className={s.field}><span className={s.label}>Nombre del evento</span>
                <input required type="text" maxLength={160} className={s.input} value={form.event_name} onChange={e => handleEventName(e.target.value)} placeholder="Boda de Naza & Gaby" />
              </label>
              <label className={s.field}><span className={s.label}>Incluye</span>
                <select className={s.select} value={form.event_type} onChange={e => set('event_type', e.target.value)}>
                  <option value="both">Invitación y lista de regalos</option>
                  <option value="invitation">Solo invitación</option>
                  <option value="gift_list">Solo lista de regalos</option>
                </select>
              </label>
            </div>
            <label className={s.field}><span className={s.label}>Dirección de la invitación</span>
              <span className={s.inputGroup}>
                <Icon name="link" size={16} />
                <input required pattern="[a-z0-9]+(-[a-z0-9]+)*" type="text" className={s.input} value={form.slug} onChange={e => { setSlugEdited(true); set('slug', slugify(e.target.value) + (e.target.value.endsWith('-') ? '-' : '')) }} placeholder="boda-naza-gaby" />
              </span>
              <span className={s.hint}>Quedará en /inv/{form.slug || 'boda-naza-gaby'}. Solo minúsculas, números y guiones.</span>
            </label>
            <div className={s.fieldRow}>
              <label className={s.field}><span className={s.label}>Fecha <em>· opcional</em></span>
                <input type="date" className={s.input} value={form.event_date} onChange={e => set('event_date', e.target.value)} />
              </label>
              <label className={s.field}><span className={s.label}>Capacidad máxima <em>· opcional</em></span>
                <input type="number" className={s.input} min="1" value={form.max_capacity} onChange={e => set('max_capacity', e.target.value)} placeholder="Sin límite" />
              </label>
            </div>
            <label className={s.field}><span className={s.label}>Lugar <em>· opcional</em></span>
              <input type="text" className={s.input} maxLength={300} value={form.venue} onChange={e => set('venue', e.target.value)} placeholder="Estancia La Soñada, Luján" />
            </label>
            <label className={s.field}><span className={s.label}>URL externa <em>· opcional</em></span>
              <input type="url" className={s.input} value={form.custom_url} onChange={e => set('custom_url', e.target.value)} placeholder="https://boda-naza-gaby.vercel.app" />
              <span className={s.hint}>Solo si la invitación ya está publicada en otro sitio.</span>
            </label>
          </div>
        </section>

        {error && <p className={s.formError} role="alert"><Icon name="alert" size={16} />{error}</p>}

        <div className={s.formActions}>
          <Link href="/admin/clientes" className={s.btnGhost}>Cancelar</Link>
          <button type="submit" className={s.btnPrimary} disabled={loading}>{loading ? <><span className={s.spinner} />Creando…</> : <><Icon name="check" size={16} />Crear cliente</>}</button>
        </div>
      </form>
    </div>
  )
}
