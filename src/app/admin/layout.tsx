import type { Metadata } from 'next'
import { AdminNav } from '@/components/AdminNav'
import { TopBar } from '@/components/TopBar'
import { requireAdmin } from '@/lib/auth'

export const metadata: Metadata = { title: 'ادمین' }
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const u = await requireAdmin()
  return <><TopBar user={u} area="admin" /><main className="page page-admin"><AdminNav />{children}</main></>
}
