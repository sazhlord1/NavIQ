import { AddAdmin, RankSwitch, RemoveAdmin } from '@/components/Admin'
import { isMain, requireMain } from '@/lib/auth'
import { listAdmins, listTasks } from '@/lib/db'
import { fa, faAgo } from '@/lib/fa'

export default async function Team() {
  await requireMain()
  const [admins, tasks] = await Promise.all([listAdmins(), listTasks()])
  return (
    <>
      <h1>ادمین‌ها</h1>
      <p className="muted">ادمین‌ها فقط تسک‌هایی را می‌بینند که شما به آن‌ها ارجاع داده‌اید و می‌توانند همان‌ها را ویرایش و بین ستون‌ها جابه‌جا کنند. ارجاع، تنظیمات و ناشرها فقط دست ادمین اصلی است.</p>
      <section className="block"><h2>افزودن ادمین</h2><AddAdmin /></section>
      <ul className="team">
        {admins.map(a => (
          <li key={a.id}><span className="avatar" aria-hidden="true">{(a.name || a.email).slice(0, 1)}</span>
            <div><strong>{a.name || a.email}</strong><small dir="ltr">{a.email}</small></div>
            <span className={`pill ${a.telegram_id ? 'pill-ok' : 'pill-amber'}`}>{a.telegram_id ? 'تلگرام وصل است' : 'تلگرام وصل نیست'}</span>
            <span className="muted">{isMain(a) ? 'همه تسک‌ها' : `${fa(tasks.filter(t => t.assignees?.some(x => x.admin_id === a.id)).length)} تسک`}، {faAgo(a.last_seen_at)}</span>
            {isMain(a) ? <span className="pill pill-ok">ادمین اصلی</span> : <><RankSwitch key={String(a.can_rank)} id={a.id} on={a.can_rank} name={a.name || a.email} text /><RemoveAdmin id={a.id} name={a.name || a.email} /></>}</li>))}
      </ul>
    </>
  )
}
