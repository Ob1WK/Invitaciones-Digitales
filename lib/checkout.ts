import { db } from './db'
export async function getCatalog() {
  const plans = await db<{ id: string; price: string | null }[]>`SELECT id, price FROM plans`
  const [bank] = await db<{ holder: string; bank: string; alias: string; cbu: string }[]>`SELECT holder, bank, alias, cbu FROM business_settings WHERE id = true`
  return { plans: [...plans], bank }
}

// Solo los precios de los planes: es lo único que se muestra en la web pública.
export async function getPlanPrices() {
  const rows = await db<{ id: string; price: string | null }[]>`SELECT id, price FROM plans`
  return Object.fromEntries(rows.map(row => [row.id, row.price === null ? null : Number(row.price)])) as Record<string, number | null>
}
