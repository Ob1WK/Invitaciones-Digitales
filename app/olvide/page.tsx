import type { Metadata } from 'next'
import Link from 'next/link'
import AuthLayout from '@/components/auth/AuthLayout'
import RecoverForm from '@/components/auth/RecoverForm'

export const metadata: Metadata = { title: 'Recuperar contraseña', robots: { index: false, follow: false } }

export default function ForgotPage() {
  return (
    <AuthLayout title="Recuperá tu contraseña" subtitle="Te enviamos un enlace por email para que elijas una contraseña nueva."
      footer={<>¿La recordaste? <Link href="/login">Ingresá</Link></>}>
      <RecoverForm mode="forgot" />
    </AuthLayout>
  )
}
