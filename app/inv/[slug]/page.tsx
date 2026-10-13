import { permanentRedirect } from 'next/navigation'

// Dirección anterior de las invitaciones: /inv/<dirección>. Se conserva para los enlaces ya compartidos.
export default async function Page({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ i?: string }> }) {
  const [{ slug }, query] = await Promise.all([params, searchParams])
  permanentRedirect(`/${slug}${typeof query.i === 'string' ? `?i=${encodeURIComponent(query.i)}` : ''}`)
}
