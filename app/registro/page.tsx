import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { getSession } from '@/lib/auth/session'
import AuthLayout from '@/components/auth/AuthLayout'
import AuthForm from '@/components/auth/AuthForm'

export const metadata: Metadata = { title: 'Crear cuenta', description: 'Creá tu cuenta gratis, explorá los diseños y elegí el plan ideal para tu evento.' }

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
