import Link from 'next/link'
import { logout } from '@/app/actions'
import { isMain } from '@/lib/auth'
import { unreadNotes, type Profile } from '@/lib/db'
import { Glyph } from './Icon'
import { Logo } from './Logo'
import { Rail } from './Rail'

/** قاب همه‌ی صفحه‌ها به جز خود فرم. data-area پالت را تعیین می‌کند: ناشر بنفش، ادمین فیروزه‌ای. */
export async function Shell({ user, area, children }: { user: Profile; area: 'publisher' | 'admin'; children: React.ReactNode }) {
  const unread = user.role === 'admin' ? (await unreadNotes(user.id)).length : 0
  return (
    <div className="shell" data-area={area}>
      <Rail area={area} admin={user.role === 'admin'} main={isMain(user)} unread={unread} />
      <div className="panel">
        <header className="topbar">
          <Link href={area === 'admin' ? '/admin' : '/'} className="topbar-logo" aria-label="NavIQ، صفحه اصلی"><Logo area={area} motion /></Link>
          <span className="avatar" aria-hidden="true">{(user.name || user.email).trim().slice(0, 1)}</span>
          <span className="topbar-user">{user.name || user.email}</span>
          <form action={logout}><button className="btn btn-line"><Glyph name="exit" size={17} /> خروج</button></form>
        </header>
        {children}
      </div>
    </div>
  )
}
