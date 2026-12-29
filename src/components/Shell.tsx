import Link from 'next/link'
import { logout } from '@/app/actions'
import type { Profile } from '@/lib/db'
import { Glyph } from './Icon'
import { Logo } from './Logo'
import { Rail } from './Rail'

/** قاب همه‌ی صفحه‌ها به جز خود فرم: نوار کناری + پنل، هم‌شکل نوواک‌هاب. */
export function Shell({ user, area, children }: { user: Profile; area: 'publisher' | 'admin'; children: React.ReactNode }) {
  return (
    <div className="shell">
      <Rail area={area} admin={user.role === 'admin'} />
      <div className="panel">
        <header className="topbar">
          <Link href={area === 'admin' ? '/admin' : '/'} className="topbar-logo" aria-label="NavIQ، صفحه اصلی"><Logo /></Link>
          <span className="avatar" aria-hidden="true">{(user.name || user.email).trim().slice(0, 1)}</span>
          <span className="topbar-user">{user.name || user.email}</span>
          <form action={logout}><button className="btn btn-line"><Glyph name="exit" size={17} /> خروج</button></form>
        </header>
        {children}
      </div>
    </div>
  )
}
