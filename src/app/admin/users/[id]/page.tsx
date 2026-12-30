import { notFound } from 'next/navigation'
import { toggleUser } from '@/app/actions'
import { RankSwitch } from '@/components/Admin'
import { Timeline } from '@/components/Bits'
import { ResetPassword } from '@/components/Forms'
import { TaskList } from '@/components/TaskList'
import { isMain, requireMain } from '@/lib/auth'
import { getProfile, listAdmins, listActivity, listTasks } from '@/lib/db'
import { measureOld } from '@/lib/measure'
import { env } from '@/lib/env'
import { faAgo, faDay } from '@/lib/fa'

export default async function UserPage({ params }: { params: Promise<{ id: string }> }) {
  await requireMain()
  const { id } = await params
  const p = /^[0-9a-f-]{36}$/i.test(id) ? await getProfile(id) : null
  if (!p) notFound()
  const [admins, tasks, history] = await Promise.all([listAdmins(), listTasks({ owner: id }).then(measureOld), listActivity({ actorId: id, limit: 100 })])
  const team = admins.filter(a => a.active && !isMain(a)).map(a => ({ id: a.id, name: a.name, email: a.email, telegram: !!a.telegram_id }))
  return (
    <>
      <div className="page-head"><div><h1>{p.name}</h1><p className="muted"><bdi dir="ltr">{p.email}</bdi>، عضو از {faDay(p.created_at)}، آخرین حضور: {faAgo(p.last_seen_at)}</p></div>
        <div className="row">{!isMain(p) && <RankSwitch key={String(p.can_rank)} id={id} on={p.can_rank} name={p.name} text />}
        {p.role === 'publisher' && <form action={toggleUser.bind(null, id)}><button className="btn btn-line">{p.active ? 'غیرفعال کردن حساب' : 'فعال کردن حساب'}</button></form>}</div></div>
      {tasks.length ? <TaskList tasks={tasks} admin="main" team={team} /> : <p className="muted">هنوز تسکی نساخته است.</p>}
      <div className="cols">
        <section><h2>تاریخچه</h2><Timeline items={history} /></section>
        {p.role === 'publisher' && <aside><h2>رمز عبور</h2><ResetPassword id={id} email={p.email} url={env.appUrl} /></aside>}
      </div>
    </>
  )
}
