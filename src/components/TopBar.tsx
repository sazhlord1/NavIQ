import Link from 'next/link'
import { logout } from '@/app/actions'
import type { Profile } from '@/lib/db'
import { Glyph } from './Icon'
import { Logo } from './Logo'

export function TopBar({ user, area }: { user: Profile; area: 'publisher' | 'admin' }) {
  return (
    <header className="topbar">
      <Link href={area === 'admin' ? '/admin' : '/'} className="topbar-logo" aria-label="NavIQ، صفحه اصلی"><Logo /></Link>
      {user.role === 'admin' && <Link className="link" href={area === 'admin' ? '/' : '/admin'}>{area === 'admin' ? 'دیدن پنل ناشر' : 'برگشت به ادمین'}</Link>}
      <span className="topbar-user">{user.name || user.email}</span>
      <form action={logout}><button className="btn btn-quiet"><Glyph name="exit" /> خروج</button></form>
    </header>
  )
}
