import { NextResponse } from 'next/server'
import { requireClient } from '@/lib/auth/client'
import { db } from '@/lib/db'
import { SLUG_MAX, slugError } from '@/lib/slug'

const MONTHS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic']

// Alternativas cuando la dirección elegida ya la tiene otra invitación: se les agrega el año, el mes o un número.
function candidates(base: string, eventDate: string | null) {
  const date = eventDate && /^\d{4}-\d{2}-\d{2}/.test(eventDate) ? eventDate : null
  const year = date ? date.slice(0, 4) : String(new Date().getFullYear() + 1)
  const month = date ? MONTHS[Number(date.slice(5, 7)) - 1] : null
  const suffixes = [year, ...(month ? [`${month}-${year}`] : []), '2', '3']
  return suffixes.map(suffix => `${base.slice(0, SLUG_MAX - suffix.length - 1).replace(/-+$/, '')}-${suffix}`)
}

// Disponibilidad de una dirección para la invitación del cliente (la consulta el editor mientras escribe).
export async function GET(req: Request) {
  const auth = await requireClient('editor')
  if (auth.response) return auth.response
  const slug = (new URL(req.url).searchParams.get('slug') ?? '').trim().toLowerCase()
  const problem = slugError(slug)
  if (problem) return NextResponse.json({ available: false, error: problem, suggestions: [] })

  const [taken] = await db`SELECT 1 FROM events WHERE slug = ${slug} AND client_id <> ${auth.session.userId} LIMIT 1`
  if (!taken) return NextResponse.json({ available: true, error: null, suggestions: [] }, { headers: { 'Cache-Control': 'no-store' } })

  const [own] = await db<Array<{ event_date: string | null }>>`SELECT event_date::text AS event_date FROM events WHERE client_id = ${auth.session.userId} LIMIT 1`
  const options = candidates(slug, own?.event_date ?? null).filter(option => slugError(option) === null)
  const used = await db<Array<{ slug: string }>>`SELECT slug FROM events WHERE slug IN ${db(options)}`
  const usedSet = new Set(used.map(row => row.slug))
  const suggestions = options.filter(option => !usedSet.has(option)).slice(0, 3)
  return NextResponse.json({ available: false, error: 'Esa dirección ya está en uso. Elegí otra.', suggestions }, { headers: { 'Cache-Control': 'no-store' } })
}
