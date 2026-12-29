import { notFound } from 'next/navigation'
import { toggleUser } from '@/app/actions'
import { Timeline } from '@/components/Bits'
import { ResetPassword } from '@/components/Forms'
import { TaskList } from '@/components/TaskList'
import { requireAdmin } from '@/lib/auth'
import { getProfile, listActivity, listTasks } from '@/lib/db'
import { env } from '@/lib/env'
import { faAgo, faDay } from '@/lib/fa'

export default async function UserPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin()
  const { id } = await params
  const p = /^[0-9a-f-]{36}$/i.test(id) ? await getProfile(id) : null
  if (!p) notFound()
  const [tasks, history] = await Promise.all([listTasks(id), listActivity({ actorId: id, limit: 100 })])
  return (
    <>
      <div className="page-head"><div><h1>{p.name}</h1><p className="muted"><bdi dir="ltr">{p.email}</bdi>، عضو از {faDay(p.created_at)}، آخرین حضور: {faAgo(p.last_seen_at)}</p></div>
        {p.role === 'publisher' && <form action={toggleUser.bind(null, id)}><button className="btn btn-line">{p.active ? 'غیرفعال کردن حساب' : 'فعال کردن حساب'}</button></form>}</div>
      <div className="cols">
        <section><h2>تسک‌ها</h2>{tasks.length ? <TaskList tasks={tasks} admin /> : <p className="muted">هنوز تسکی نساخته است.</p>}</section>
        <aside>{p.role === 'publisher' && <><h2>رمز عبور</h2><ResetPassword id={id} email={p.email} url={env.appUrl} /></>}<h2>تاریخچه</h2><Timeline items={history} /></aside>
      </div>
    </>
  )
}
