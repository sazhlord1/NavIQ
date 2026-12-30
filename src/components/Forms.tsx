'use client'
import { useActionState, useState, useTransition } from 'react'
import { connectBot, createUser, login, signup, removeDraft, resetPassword, retryDelivery, saveChat, setOutcome, type State } from '@/app/actions'
import type { Outcome } from '@/lib/db'
import { Glyph } from './Icon'

export const Note = ({ s }: { s: State }) => s ? <p className={`msg ${s.error ? 'msg-bad' : 'msg-ok'}`} role={s.error ? 'alert' : 'status'}>{s.error ?? s.ok}</p> : null

export function LoginForm() {
  const [s, act, busy] = useActionState(login, null)
  const [see, setSee] = useState(false), [email, setEmail] = useState('')
  return (
    <form action={act} className="stack">
      <label className="lab">ایمیل<input className="input input-ltr" dir="ltr" type="email" name="email" autoComplete="username" required value={email} onChange={e => setEmail(e.target.value)} /></label>
      <label className="lab">رمز عبور
        <span className="pass"><input className="input input-ltr" dir="ltr" type={see ? 'text' : 'password'} name="password" autoComplete="current-password" required />
          <button type="button" className="link" onClick={() => setSee(!see)}>{see ? 'پنهان کردن' : 'نمایش'}</button></span></label>
      <Note s={s} />
      <button className="btn btn-go" disabled={busy}>{busy ? 'در حال ورود...' : 'ورود'}</button>
    </form>
  )
}

export function SignupForm() {
  const [s, act, busy] = useActionState(signup, null)
  const [see, setSee] = useState(false), [v, setV] = useState({ name: '', email: '' })
  return (
    <form action={act} className="stack">
      <label className="lab">نام شما یا مجموعه<input className="input" name="name" required maxLength={120} autoComplete="name" value={v.name} onChange={e => setV({ ...v, name: e.target.value })} /></label>
      <label className="lab">ایمیل<input className="input input-ltr" dir="ltr" type="email" name="email" autoComplete="username" required value={v.email} onChange={e => setV({ ...v, email: e.target.value })} /></label>
      <label className="lab">رمز عبور، دست‌کم ۸ کاراکتر
        <span className="pass"><input className="input input-ltr" dir="ltr" type={see ? 'text' : 'password'} name="password" autoComplete="new-password" required minLength={8} />
          <button type="button" className="link" onClick={() => setSee(!see)}>{see ? 'پنهان کردن' : 'نمایش'}</button></span></label>
      <Note s={s} />
      <button className="btn btn-go" disabled={busy}>{busy ? 'در حال ساخت حساب...' : 'ساختن حساب'}</button>
    </form>
  )
}

const LABEL: Record<Outcome, string> = { open: 'ثبت نتیجه', success: 'موفق', fail: 'ناموفق' }
export function OutcomePicker({ id, value, title }: { id: string; value: Outcome; title: string }) {
  const [v, setV] = useState(value), [busy, go] = useTransition(), [bad, setBad] = useState(false)
  return (
    <label className={`outcome outcome-${v}`}><span className="sr">نتیجه {title}</span>
      <select value={v} disabled={busy} onChange={e => { const n = e.target.value as Outcome, old = v; setV(n); setBad(false); go(async () => { const r = await setOutcome(id, n).catch(() => ({ error: 'x' }) as State); if (r?.error) { setV(old); setBad(true) } }) }}>
        {(Object.keys(LABEL) as Outcome[]).map(k => <option key={k} value={k}>{LABEL[k]}</option>)}
      </select><Glyph name="down" size={14} />{bad && <span className="msg msg-bad" role="alert">ثبت نشد</span>}
    </label>
  )
}
export function Retry({ id }: { id: string }) {
  const [s, setS] = useState<State>(null), [busy, go] = useTransition()
  return <><button className="btn btn-line" disabled={busy} onClick={() => go(async () => setS(await retryDelivery(id).catch(() => ({ error: 'اینترنت را بررسی کنید و دوباره بزنید.' }))))}>{busy ? 'در حال ارسال...' : 'ارسال دوباره به تلگرام'}</button><Note s={s} /></>
}
export function DeleteDraft({ id, title }: { id: string; title: string }) {
  const [busy, go] = useTransition()
  return <button className="btn btn-quiet" disabled={busy} onClick={() => { if (confirm(`پیش‌نویس «${title}» و فایل‌هایش برای همیشه حذف شود؟`)) go(() => removeDraft(id)) }}><Glyph name="trash" /> حذف پیش‌نویس</button>
}

/* ---------- ادمین ---------- */
const generate = () => { const c = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789'; const out: string[] = []; while (out.length < 12) { const b = crypto.getRandomValues(new Uint8Array(1))[0]; if (b < 220) out.push(c[b % c.length]) } return out.join('') }
export const Generate = ({ onMake }: { onMake: (v: string) => void }) => <button type="button" className="link" onClick={() => onMake(generate())}>بساز</button>
function Copy({ text, children }: { text: string; children: React.ReactNode }) {
  const [ok, setOk] = useState(false)
  return <button type="button" className="btn btn-line" onClick={async () => { try { await navigator.clipboard.writeText(text); setOk(true); setTimeout(() => setOk(false), 2000) } catch {} }}><Glyph name={ok ? 'check' : 'copy'} size={16} /> {ok ? 'کپی شد' : children}</button>
}
const invite = (url: string, email: string, pw: string) => `سلام،\nحساب شما در NavIQ آماده است.\n\nآدرس: ${url}/login\nایمیل: ${email}\nرمز عبور: ${pw}\n\nبعد از ورود، روی «تعریف تسک جدید» بزنید و فرم پروژه را پر کنید.`

export function CreateUser({ url }: { url: string }) {
  const [v, setV] = useState({ name: '', email: '', password: '' }), [sent, setSent] = useState<typeof v | null>(null)
  const [s, act, busy] = useActionState(async (p: State, f: FormData) => { const r = await createUser(p, f); if (r?.ok) { setSent(v); setV({ name: '', email: '', password: '' }) } return r }, null)
  const on = (k: keyof typeof v) => (e: React.ChangeEvent<HTMLInputElement>) => setV({ ...v, [k]: e.target.value })
  const body = sent && invite(url, sent.email, sent.password)
  return (
    <div className="stack">
      <form action={act} className="grid3">
        <label className="lab">نام ناشر<input className="input" name="name" required maxLength={120} value={v.name} onChange={on('name')} /></label>
        <label className="lab">ایمیل<input className="input input-ltr" dir="ltr" type="email" name="email" required value={v.email} onChange={on('email')} autoComplete="off" /></label>
        <label className="lab">رمز عبور<span className="pass"><input className="input input-ltr" dir="ltr" name="password" required minLength={8} value={v.password} onChange={on('password')} autoComplete="off" /><button type="button" className="link" onClick={() => setV({ ...v, password: generate() })}>بساز</button></span></label>
        <button className="btn btn-go" disabled={busy}>{busy ? 'در حال ساخت...' : 'ساختن حساب'}</button>
      </form>
      <Note s={s} />
      {sent && body && !s?.error && (
        <div className="note"><strong>متن آماده برای ایمیل {sent.name}</strong><span>رمز بعد از بستن این صفحه دیگر نمایش داده نمی‌شود.</span><pre dir="auto">{body}</pre>
          <div className="row"><Copy text={body}>کپی متن</Copy><a className="btn btn-line" href={`mailto:${encodeURIComponent(sent.email)}?subject=${encodeURIComponent('حساب شما در NavIQ')}&body=${encodeURIComponent(body)}`}>باز کردن در ایمیل</a></div></div>)}
    </div>
  )
}
export function ResetPassword({ id, email, url }: { id: string; email: string; url: string }) {
  const [pw, setPw] = useState(''), [last, setLast] = useState('')
  const [s, act, busy] = useActionState(async (p: State, f: FormData) => { const r = await resetPassword(id, p, f); if (r?.ok) { setLast(pw); setPw('') } return r }, null)
  return (
    <form action={act} className="stack">
      <label className="lab">رمز عبور جدید<span className="pass"><input className="input input-ltr" dir="ltr" name="password" minLength={8} required autoComplete="off" value={pw} onChange={e => setPw(e.target.value)} /><button type="button" className="link" onClick={() => setPw(generate())}>بساز</button></span></label>
      <Note s={s} />
      <div className="row"><button className="btn btn-line" disabled={busy}>ثبت رمز جدید</button>{last && s?.ok && <Copy text={invite(url, email, last)}>کپی متن ایمیل</Copy>}</div>
    </form>
  )
}
export function ChatForm({ chat }: { chat: string }) {
  const [v, setV] = useState(chat); const [s, act, busy] = useActionState(saveChat, null)
  return <form action={act} className="stack"><label className="lab">شناسه گروه<input className="input input-ltr" dir="ltr" name="chat" value={v} onChange={e => setV(e.target.value)} placeholder="-1001234567890" /></label><Note s={s} /><button className="btn btn-go" disabled={busy}>{busy ? 'در حال بررسی...' : v.trim() ? 'ذخیره و ارسال پیام آزمایشی' : 'بدون گروه ذخیره شود'}</button></form>
}
export function ConnectBot({ on }: { on: boolean }) {
  const [s, act, busy] = useActionState(connectBot, null)
  return <form action={act} className="stack"><Note s={s} /><button className={`btn ${on ? 'btn-line' : 'btn-go'}`} disabled={busy}>{busy ? 'در حال اتصال...' : on ? 'اتصال دوباره' : 'اتصال ربات'}</button></form>
}
