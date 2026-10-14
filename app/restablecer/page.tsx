import type { Metadata } from 'next'
import Link from 'next/link'
import AuthLayout from '@/components/auth/AuthLayout'
import RecoverForm from '@/components/auth/RecoverForm'

export const metadata: Metadata = { title: 'Nueva contraseña', robots: { index: false, follow: false } }

export default async function ResetPage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token } = await searchParams
  if (!token) {
    return (
      <AuthLayout title="Enlace incompleto" subtitle="El enlace no es válido. Pedí uno nuevo para elegir tu contraseña."
        footer={<><Link href="/olvide">Pedir un enlace nuevo</Link></>}>
        <p className="sr-only">Enlace incompleto</p>
      </AuthLayout>
    )
  }
  return (
    <AuthLayout title="Elegí tu contraseña nueva" subtitle="Cuando la guardes ingresás directo a tu panel."
      footer={<>¿El enlace no funciona? <Link href="/olvide">Pedí otro</Link></>}>
      <RecoverForm mode="reset" token={token} />
    </AuthLayout>
  )
}
