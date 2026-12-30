import Link from 'next/link'
import { MarkRead } from '@/components/Admin'
import { TaskList } from '@/components/TaskList'
import { isMain, requireAdmin } from '@/lib/auth'
import { listAdmins, listTasks, unreadNotes, type NoteKind } from '@/lib/db'
import { measureOld } from '@/lib/measure'
import { fa, faAgo } from '@/lib/fa'

export const maxDuration = 60
const SAY: Record<NoteKind, string> = { new_task: 'درخواست تازه، منتظر ارجاع', assigned: 'به شما ارجاع شد', resent: 'نسخه تازه فرستاده شد' }

export default async function AdminTasks() {
  const u = await requireAdmin(), main = isMain(u)
  const [tasks, notes, admins] = await Promise.all([listTasks(main ? {} : { assignee: u.id }).then(measureOld), unreadNotes(u.id), main ? listAdmins() : []])
  return (
    <>
      <div><h1>{main ? 'همه تسک‌ها' : 'تسک‌های من'}</h1><p className="muted">کارت را بگیرید و در ستون دیگر رها کنید، یا وضعیت را از منوی پایین کارت عوض کنید.</p></div>
      {notes.length > 0 && (
        <section className="inbox" aria-label="اعلان‌ها">
          <header><h2>{fa(notes.length)} اعلان تازه</h2><MarkRead /></header>
          <ul>{notes.slice(0, 6).map(x => <li key={x.id}><Link href={`/tasks/${x.task_id}`}><strong>{x.task?.title || 'تسک'}</strong> {SAY[x.kind]}</Link><time>{faAgo(x.created_at)}</time></li>)}</ul>
        </section>)}
      <TaskList tasks={tasks} admin={main ? 'main' : 'member'} fresh={notes.flatMap(x => x.task_id ?? [])}
        team={admins.filter(a => a.active && !isMain(a)).map(a => ({ id: a.id, name: a.name, email: a.email, telegram: !!a.telegram_id }))} />
    </>
  )
}
