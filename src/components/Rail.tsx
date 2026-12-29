'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Glyph } from './Icon'

type Item = [href: string, label: string, icon: string]
const PUBLISHER: Item[] = [['/', 'خانه', 'home'], ['/tasks', 'تسک‌ها', 'list']]
const ADMIN: Item[] = [['/admin', 'ناشرها', 'users'], ['/admin/tasks', 'تسک‌ها', 'list'], ['/admin/activity', 'تاریخچه', 'history'], ['/admin/settings', 'تلگرام', 'chat']]

export function Rail({ area, admin }: { area: 'publisher' | 'admin'; admin: boolean }) {
  const p = usePathname()
  const on = (h: string) => p === h || (h === '/tasks' && p.startsWith('/tasks/')) || (h === '/admin' && p.startsWith('/admin/users')) || (h === '/admin/tasks' && area === 'admin' && p.startsWith('/tasks/'))
  const link = ([h, label, icon]: Item) => <Link key={h} href={h} className="rail-item" aria-current={on(h) ? 'page' : undefined}><span><Glyph name={icon} size={21} /></span>{label}</Link>
  return (
    <nav className="rail" aria-label="بخش‌ها">
      {(area === 'admin' ? ADMIN : PUBLISHER).map(link)}
      {admin && <><i className="rail-sep" />{link(area === 'admin' ? ['/', 'پنل ناشر', 'panel'] : ['/admin', 'ادمین', 'panel'])}</>}
    </nav>
  )
}
