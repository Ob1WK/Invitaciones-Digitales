import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { getSession } from '@/lib/auth/session'
import AuthLayout from '@/components/auth/AuthLayout'
import AuthForm from '@/components/auth/AuthForm'
import { pageSeo } from '@/lib/site'

export const metadata: Metadata = pageSeo({
  title: 'Crear cuenta gratis',
  description: 'Creá tu cuenta gratis, explorá los diseños de invitaciones digitales y elegí el plan ideal para tu casamiento, 15 años o evento.',
  path: '/registro',
})

export default async function RegisterPage() {
  const session = await getSession()
  if (session) redirect(session.role === 'admin' ? '/admin' : '/dashboard')
  return (
    <AuthLayout title="Tu celebración empieza acá" subtitle="Creá tu cuenta en segundos para ver los planes y elegir tu diseño."
      footer={<>¿Ya tenés una cuenta? <Link href="/login">Ingresá</Link></>}>
      <AuthForm mode="register" />
    </AuthLayout>
  )
}
