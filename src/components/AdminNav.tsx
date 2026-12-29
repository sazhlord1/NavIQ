'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
const ITEMS = [['/admin', 'ناشرها'], ['/admin/tasks', 'تسک‌ها'], ['/admin/activity', 'تاریخچه'], ['/admin/settings', 'تلگرام']]
export function AdminNav() {
  const p = usePathname()
  return <nav className="tabs" aria-label="بخش‌های ادمین">{ITEMS.map(([h, t]) => <Link key={h} href={h} aria-current={p === h || (h === '/admin' && p.startsWith('/admin/users')) ? 'page' : undefined}>{t}</Link>)}</nav>
}
