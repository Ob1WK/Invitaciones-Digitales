import { revalidateTag } from 'next/cache'

// La invitación pública se cachea por dirección: cada visita de un invitado no consulta la base.
// Todo cambio que la afecte (guardar en el editor, aprobar o suspender, borrar) invalida su etiqueta.
export const invitationTag = (slug: string) => `inv:${slug}`

// expire: 0 => el próximo visitante ya ve el cambio, sin servir la versión vieja mientras se regenera.
export function refreshInvitation(...slugs: Array<string | null | undefined>) {
  for (const slug of new Set(slugs)) if (slug) revalidateTag(invitationTag(slug), { expire: 0 })
}
