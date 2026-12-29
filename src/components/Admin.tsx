'use client'
import { useRouter } from 'next/navigation'
import { useActionState, useRef, useState, useTransition } from 'react'
import { addAdmin, assignTask, changeGrade, connectMyTelegram, deleteCard, markRead, removeAdmin, type State } from '@/app/actions'
import type { Grade } from '@/lib/grading'
import { Confirm } from './Confirm'
import { Glyph } from './Icon'
import { Generate, Note } from './Forms'

export type Mate = { id: string; name: string; email: string; telegram: boolean }

/** دکمه‌ی ارجاع روی کارت؛ فقط ادمین اصلی می‌بیند. */
export function Assign({ id, title, team, chosen }: { id: string; title: string; team: Mate[]; chosen: string[] }) {
  const box = useRef<HTMLDialogElement>(null), [pick, setPick] = useState(chosen), [s, setS] = useState<State>(null), [busy, go] = useTransition(), router = useRouter()
  const open = () => { setPick(chosen); setS(null); box.current?.showModal() }
  const save = () => go(async () => {
    const r = await assignTask(id, pick).catch(() => ({ error: 'ارجاع ثبت نشد. اینترنت را بررسی کنید و دوباره بزنید.' }) as State)
    if (r?.error) setS(r); else box.current?.close()
    router.refresh()
  })
  const same = pick.length === chosen.length && pick.every(x => chosen.includes(x))
  return (
    <>
      <button type="button" className={`btn btn-small ${chosen.length ? 'btn-line' : 'btn-go'}`} onClick={open}><Glyph name="assign" size={16} /> {chosen.length ? 'تغییر ارجاع' : 'ارجاع'}</button>
      <dialog ref={box} className="dialog" onClick={e => { if (e.target === e.currentTarget) box.current?.close() }}>
        <div className="stack">
          <h2>ارجاع «{title}»</h2>
          {team.length ? <>
            <p className="muted">بریف به تلگرام هر کس که انتخاب کنید می‌رود و در پنلش اعلان می‌گیرد.</p>
            <ul className="mates">{team.map(m => (
              <li key={m.id}><label><input type="checkbox" checked={pick.includes(m.id)} onChange={() => setPick(p => p.includes(m.id) ? p.filter(x => x !== m.id) : [...p, m.id])} />
                <span className="avatar" aria-hidden="true">{(m.name || m.email).slice(0, 1)}</span><span><strong>{m.name || m.email}</strong><small>{m.telegram ? 'تلگرام وصل است' : 'تلگرام وصل نیست؛ فقط در پنل خبر می‌گیرد'}</small></span></label></li>))}</ul>
          </> : <p>هنوز ادمین دیگری ندارید. اول از بخش «ادمین‌ها» یک نفر اضافه کنید.</p>}
          <Note s={s} />
          <div className="row">{team.length > 0 && <button type="button" className="btn btn-go" disabled={busy || same} onClick={save}>{busy ? 'در حال ارسال...' : 'ثبت ارجاع'}</button>}<button type="button" className="btn btn-line" onClick={() => box.current?.close()}>بستن</button></div>
        </div>
      </dialog>
    </>
  )
}

/** حذف کارت از بورد؛ فقط ادمین اصلی می‌بیند و سرور هم دوباره بررسی می‌کند. */
export function DeleteCard({ id, title, code }: { id: string; title: string; code: string }) {
  const router = useRouter()
  return (
    <Confirm label="حذف" name={title} icon="trash" className="btn btn-quiet btn-small btn-cancel" title={`«${title}» حذف شود؟`} yes="حذف کارت" busyText="در حال حذف..." onYes={async () => { const r = await deleteCard(id); router.refresh(); return r }}>
      کارت {code} با همه نسخه‌ها و فایل‌هایش از پنل شما، ناشر و طراح پاک می‌شود. این کار برگشت ندارد.
    </Confirm>)
}

const MEAN: Record<Grade, string> = { A: 'آماده ارائه', B: 'نیازمند توسعه', C: 'نیازمند تکمیل' }
export function GradePicker({ id, value, title }: { id: string; value: Grade | null; title: string }) {
  const [v, setV] = useState(value), [busy, go] = useTransition(), [bad, setBad] = useState(false), router = useRouter()
  return (
    <label className={`grade grade-pick grade-${v ?? 'none'}`}><span className="sr">گرید {title}</span>
      <select value={v ?? ''} disabled={busy} onChange={e => { const n = e.target.value as Grade, old = v; setV(n); setBad(false); go(async () => { const r = await changeGrade(id, n).catch(() => ({ error: 'x' }) as State); if (r?.error) { setV(old); setBad(true) } router.refresh() }) }}>
        {!v && <option value="" disabled>بدون گرید</option>}
        {(['A', 'B', 'C'] as Grade[]).map(g => <option key={g} value={g}>{g}، {MEAN[g]}</option>)}
      </select><Glyph name="down" size={13} />{bad && <span className="msg msg-bad" role="alert">ثبت نشد</span>}
    </label>
  )
}
export function MarkRead() {
  const [busy, go] = useTransition()
  return <button className="btn btn-line btn-small" disabled={busy} onClick={() => go(() => markRead())}>همه را دیدم</button>
}
export function ConnectMine({ name }: { name: string | null }) {
  const [s, setS] = useState<{ url?: string; error?: string }>({}), [busy, go] = useTransition()
  return (
    <div className="stack">
      {s.url ? <div className="row"><a className="btn btn-go" href={s.url} target="_blank" rel="noopener noreferrer">باز کردن تلگرام و زدن Start</a><span className="muted">بعد همین صفحه را تازه کنید.</span></div>
        : <button className={`btn ${name === null ? 'btn-go' : 'btn-line'}`} disabled={busy} onClick={() => go(async () => setS(await connectMyTelegram().catch(() => ({ error: 'لینک ساخته نشد. دوباره بزنید.' }))))}>{busy ? 'در حال ساخت لینک...' : name === null ? 'وصل کردن تلگرام من' : 'وصل کردن حساب دیگر'}</button>}
      {s.error && <p className="msg msg-bad" role="alert">{s.error}</p>}
    </div>
  )
}
export function AddAdmin() {
  const [s, act, busy] = useActionState(addAdmin, null), [pw, setPw] = useState('')
  return (
    <form action={act} className="stack">
      <div className="grid3">
        <label className="lab">ایمیل<input className="input input-ltr" dir="ltr" type="email" name="email" required autoComplete="off" /></label>
        <label className="lab">نام<input className="input" name="name" maxLength={120} autoComplete="off" /></label>
        <label className="lab">رمز عبور<span className="pass"><input className="input input-ltr" dir="ltr" name="password" value={pw} onChange={e => setPw(e.target.value)} autoComplete="off" /><Generate onMake={setPw} /></span></label>
        <button className="btn btn-go" disabled={busy}>{busy ? 'در حال ثبت...' : 'افزودن ادمین'}</button>
      </div>
      <p className="muted">اگر این ایمیل از قبل حساب دارد، فقط ایمیل کافی است و رمزش عوض نمی‌شود.</p>
      <Note s={s} />
    </form>
  )
}
export function RemoveAdmin({ id, name }: { id: string; name: string }) {
  const [busy, go] = useTransition()
  return <button className="btn btn-line btn-small" disabled={busy} onClick={() => { if (confirm(`${name} دیگر ادمین نباشد؟ حسابش به‌عنوان ناشر می‌ماند و تسک‌های ارجاع‌شده را دیگر نمی‌بیند.`)) go(() => removeAdmin(id)) }}>برداشتن از ادمین‌ها</button>
}
