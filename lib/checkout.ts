import { db } from './db'
export async function getCatalog() {
  const plans = await db<{ id: string; price: string | null }[]>`SELECT id, price FROM plans`
  const [bank] = await db<{ holder: string; bank: string; alias: string; cbu: string }[]>`SELECT holder, bank, alias, cbu FROM business_settings WHERE id = true`
  return { plans: [...plans], bank }
}
