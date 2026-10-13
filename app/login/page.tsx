import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { getSession } from '@/lib/auth/session'
import AuthLayout from '@/components/auth/AuthLayout'
import AuthForm from '@/components/auth/AuthForm'

export const metadata: Metadata = { title: 'Ingresar', description: 'Ingresá a tu panel para editar tu invitación y ver las confirmaciones.', robots: { index: false, follow: true } }

export default async function LoginPage() {
  // Con sesión válida no tiene sentido volver a ingresar.
  const session = await getSession()
  if (session) redirect(session.role === 'admin' ? '/admin' : '/dashboard')
  return (
    <AuthLayout title="Te damos la bienvenida" subtitle="Ingresá para editar tu invitación y seguir las respuestas de tus invitados."
      footer={<>¿Todavía no tenés cuenta? <Link href="/registro">Creala gratis</Link></>}>
      <AuthForm mode="login" />
    </AuthLayout>
  )
}
