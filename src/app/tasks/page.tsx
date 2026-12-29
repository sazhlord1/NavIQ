import type { Metadata } from 'next'
import Link from 'next/link'
import { newTask } from '../actions'
import { TaskList } from '@/components/TaskList'
import { Mascot } from '@/components/Mascot'
import { TopBar } from '@/components/TopBar'
import { Glyph } from '@/components/Icon'
import { requireUser } from '@/lib/auth'
import { listTasks } from '@/lib/db'
import { fa } from '@/lib/fa'

export const metadata: Metadata = { title: 'تسک‌های قبلی' }
const TABS = { all: 'همه', sent: 'ارسال‌شده', draft: 'پیش‌نویس', success: 'موفق', fail: 'ناموفق' }

export default async function Tasks({ searchParams }: { searchParams: Promise<{ t?: string }> }) {
  const u = await requireUser(), all = await listTasks(u.id), { t } = await searchParams
  const tab = t && Object.hasOwn(TABS, t) ? t as keyof typeof TABS : 'all'
  const pass = (k: keyof typeof TABS) => all.filter(x => k === 'all' || (k === 'sent' ? x.version > 0 : k === 'draft' ? !x.version : x.version > 0 && x.outcome === k))
  const list = pass(tab)
  return (
    <>
      <TopBar user={u} area="publisher" />
      <main className="page">
        <div className="page-head"><h1>تسک‌های قبلی</h1><form action={newTask}><button className="btn btn-go"><Glyph name="plus" size={16} /> تعریف تسک جدید</button></form></div>
        {all.length > 0 && <nav className="tabs" aria-label="فیلتر">{(Object.keys(TABS) as (keyof typeof TABS)[]).map(k => <Link key={k} href={k === 'all' ? '/tasks' : `/tasks?t=${k}`} aria-current={k === tab ? 'page' : undefined}>{TABS[k]} <small>{fa(pass(k).length)}</small></Link>)}</nav>}
        {list.length ? <TaskList tasks={list} /> : (
          <div className="empty"><Mascot id="files" color="aqua" pose="wave" size={150} /><p>{all.length ? 'در این دسته تسکی نیست.' : 'هنوز تسکی ندارید. با «تعریف تسک جدید» اولی را بسازید.'}</p></div>)}
      </main>
    </>
  )
}
