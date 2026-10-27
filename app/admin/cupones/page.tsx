import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { requireAdmin } from '@/lib/auth/admin'
import { db } from '@/lib/db'
import type { Coupon } from '@/lib/coupons'
import Coupons from './Coupons'

export const metadata: Metadata = { title: 'Cupones' }

export type CouponRow = Coupon & { note: string | null; created_at: string }

export default async function Page() {
  if (await requireAdmin()) redirect('/login')
  const coupons = await db<CouponRow[]>`
    SELECT id, code, kind, value, max_uses, used_count, expires_at, is_active, note, created_at FROM coupons ORDER BY created_at DESC`
  return <Coupons coupons={[...coupons]} />
}
