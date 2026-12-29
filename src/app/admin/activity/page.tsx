import { Timeline } from '@/components/Bits'
import { requireAdmin } from '@/lib/auth'
import { listActivity } from '@/lib/db'
export default async function AdminActivity() {
  await requireAdmin()
  return <><h1>تاریخچه</h1><p className="muted">۳۰۰ کار آخر همه کاربرها</p><Timeline items={await listActivity({ limit: 300 })} /></>
}
