import type { Metadata } from 'next'
import { Shell } from '@/components/Shell'
import { requireAdmin } from '@/lib/auth'

export const metadata: Metadata = { title: 'ادمین' }
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const u = await requireAdmin()
  return <Shell user={u} area="admin"><main className="page page-admin">{children}</main></Shell>
}
