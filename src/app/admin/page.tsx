import Link from 'next/link'
import { Timeline } from '@/components/Bits'
import { CreateUser } from '@/components/Forms'
import { Bead } from '@/components/Mascot'
import { requireAdmin } from '@/lib/auth'
import { chatId } from '@/lib/telegram'
import { listActivity, listProfiles, listTasks } from '@/lib/db'
import { env } from '@/lib/env'
import { fa, faAgo } from '@/lib/fa'
import { SECTIONS } from '@/lib/form'

export default async function Admin() {
  await requireAdmin()
  const [people, tasks, recent, chat] = await Promise.all([listProfiles(), listTasks(), listActivity({ limit: 12 }), chatId()])
  const pubs = people.filter(p => p.role === 'publisher'), sent = tasks.filter(t => t.version)
  const online = pubs.filter(p => p.last_seen_at && Date.now() - +new Date(p.last_seen_at) < 15 * 60_000)
  return (
    <>
      <h1>ناشرها</h1>
      <p className="lead"><strong>{fa(pubs.length)}</strong> ناشر دارید، <strong>{fa(online.length)}</strong> نفر همین الان در پنل است. تا امروز <strong>{fa(sent.length)}</strong> بریف برای طراح رفته و <strong>{fa(sent.filter(t => !t.grade).length)}</strong> تا منتظر گرید است.</p>
      {!chat && <div className="note note-bad"><strong>تلگرام طراح هنوز وصل نیست</strong><span>تا وصل نشود، بریف‌ها ثبت می‌شوند ولی به طراح نمی‌رسند.</span><Link className="link" href="/admin/settings">وصل کردن تلگرام</Link></div>}
      <section className="block"><h2>ساختن حساب ناشر</h2><CreateUser url={env.appUrl} /></section>
      <div className="cols">
        <section>
          <h2>همه حساب‌ها</h2>
          {pubs.length ? (
            <div className="scroll"><table className="table"><thead><tr><th>نام</th><th>آخرین حضور</th><th>تسک‌ها</th><th>ارسال‌شده</th><th>موفق</th><th>ناموفق</th></tr></thead>
              <tbody>{pubs.map((p, i) => {
                const mine = tasks.filter(t => t.owner_id === p.id), s = SECTIONS[i % 13]
                return <tr key={p.id} className={p.active ? '' : 'off'}><td><Link href={`/admin/users/${p.id}`} className="person"><Bead id={s.id} color={s.color} state={p.active ? 'done' : 'todo'} /><span><strong>{p.name}</strong><small dir="ltr">{p.email}</small></span></Link></td>
                  <td>{p.active ? online.includes(p) ? <span className="live">در پنل است</span> : faAgo(p.last_seen_at) : 'غیرفعال'}</td><td>{fa(mine.length)}</td><td>{fa(mine.filter(t => t.version).length)}</td><td>{fa(mine.filter(t => t.version && t.outcome === 'success').length)}</td><td>{fa(mine.filter(t => t.version && t.outcome === 'fail').length)}</td></tr>
              })}</tbody></table></div>
          ) : <p className="muted">هنوز ناشری ندارید. اولین حساب را از بالا بسازید.</p>}
        </section>
        <aside><h2>آخرین کارها</h2><Timeline items={recent} /></aside>
      </div>
    </>
  )
}
