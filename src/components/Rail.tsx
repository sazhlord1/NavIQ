'use client'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useEffect, useRef } from 'react'
import { fa } from '@/lib/fa'
import { Glyph } from './Icon'

type Item = [href: string, label: string, icon: string]
const PUBLISHER: Item[] = [['/', 'خانه', 'home'], ['/tasks', 'تسک‌ها', 'list']]
const MAIN: Item[] = [['/admin', 'ناشرها', 'users'], ['/admin/tasks', 'تسک‌ها', 'list'], ['/admin/team', 'ادمین‌ها', 'team'], ['/admin/activity', 'تاریخچه', 'history'], ['/admin/settings', 'تلگرام', 'chat']]
const ADMIN: Item[] = [['/admin/tasks', 'تسک‌ها', 'list'], ['/admin/settings', 'تلگرام', 'chat']]

export function Rail({ area, admin, main, unread }: { area: 'publisher' | 'admin'; admin: boolean; main: boolean; unread: number }) {
  const p = usePathname(), router = useRouter(), seen = useRef(unread)
  seen.current = unread
  // اعلان تازه بدون تازه‌کردن صفحه دیده شود
  useEffect(() => {
    if (!admin) return
    const t = setInterval(async () => {
      if (document.hidden) return
      const r = await fetch('/api/notifications').then(x => x.ok ? x.json() : null).catch(() => null) as { unread: number } | null
      if (r && r.unread !== seen.current) router.refresh()
    }, 30_000)
    return () => clearInterval(t)
  }, [admin, router])
  const on = (h: string) => p === h || (h === '/tasks' && p.startsWith('/tasks/')) || (h === '/admin' && p.startsWith('/admin/users')) || (h === '/admin/tasks' && area === 'admin' && p.startsWith('/tasks/'))
  const link = ([h, label, icon]: Item) => {
    const n = h === '/admin/tasks' ? unread : 0
    return <Link key={h} href={h} className="rail-item" aria-current={on(h) ? 'page' : undefined}><span><Glyph name={icon} size={21} />{n > 0 && <b className="badge">{fa(n > 99 ? '99+' : n)}<i className="sr"> اعلان تازه</i></b>}</span>{label}</Link>
  }
  return (
    <nav className="rail" aria-label="بخش‌ها">
      {(area === 'admin' ? main ? MAIN : ADMIN : PUBLISHER).map(link)}
      {admin && <><i className="rail-sep" />{link(area === 'admin' ? ['/', 'پنل ناشر', 'panel'] : ['/admin/tasks', 'ادمین', 'panel'])}</>}
    </nav>
  )
}
