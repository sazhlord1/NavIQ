'use client'
import { useId, useMemo, useState } from 'react'
import { isVisible, labelOf, MAX_WORKS, optionsOf, otherKey, TEXTAREA_MAX, UNITS, type Answers, type Approx, type Dates, type Money, type Question, type Value, type Work } from '@/lib/form'
import { fa, faDate, faMoney, jParse, jStr, monthLength, MONTHS, MONTH_PARTS, SEASONS, toLatin, today, weekday, type JDate } from '@/lib/fa'
import { tidy } from '@/lib/tidy'
import { BrandIcon, Glyph, OptionIcon } from './Icon'
import { Uploader, type UFile } from './Uploader'

export type FieldCtx = { answers: Answers; set: (k: string, v: Value) => void; errors: Record<string, string>; taskId: string; files: UFile[]; setFiles: (f: (x: UFile[]) => UFile[]) => void }

/** dir=auto برای ورودی خالی چپ‌به‌راست می‌شود و نقطه‌ی راهنمای فارسی را جابه‌جا می‌کند. */
const dirOf = (v: string, hint = '') => v ? 'auto' : hint.startsWith('http') ? 'ltr' : 'rtl'

export function Field({ q, ctx }: { q: Question; ctx: FieldCtx }) {
  const { answers: a, set, errors } = ctx
  const id = useId()
  if (!isVisible(q, a)) return null
  const err = errors[q.id], v = a[q.id]
  const group = ['radio', 'checkbox', 'dates', 'works', 'files', 'jdate', 'money'].includes(q.type)
  const picked = Array.isArray(v) ? v.length : 0
  const desc = [q.help && `${id}-h`, err && `${id}-e`].filter(Boolean).join(' ') || undefined
  const head = (
    <>
      <span className="q-label">{labelOf(q, a)}{q.required && <span className="star" aria-hidden="true">{'\u00a0'}*</span>}</span>
      <span className={`tag ${q.required ? 'tag-req' : ''}`}>{q.required ? 'اجباری' : 'اختیاری'}</span>
      {q.pick ? <span className="q-count" aria-live="polite">{fa(picked)} از {fa(q.pick)} انتخاب</span> : q.type === 'checkbox' && picked > 1 && <span className="q-count" aria-live="polite">{fa(picked)} انتخاب</span>}
      {q.type === 'radio' && !q.required && v && <button type="button" className="link q-clear" onClick={() => set(q.id, undefined)}>پاک کردن انتخاب</button>}
    </>
  )
  const auto = q.auto?.(a)
  const text = typeof v === 'string' ? v : ''
  const common = { id, 'aria-invalid': !!err, 'aria-describedby': desc, 'aria-required': q.required }
  const control = (() => {
    switch (q.type) {
      case 'textarea': return <Area {...common} value={text} onChange={x => set(q.id, x)} placeholder={q.placeholder} />
      case 'text': return <input {...common} className="input" value={text} maxLength={q.max} placeholder={q.placeholder} dir={dirOf(text, q.placeholder)} onChange={e => set(q.id, e.target.value)} />
      case 'tel': return <input {...common} className="input input-ltr" type="tel" inputMode="tel" autoComplete="tel" dir="ltr" value={text} maxLength={q.max} placeholder={q.placeholder} onChange={e => set(q.id, e.target.value)} />
      case 'email': return <input {...common} className="input input-ltr" type="email" autoComplete="email" dir="ltr" value={text} maxLength={q.max} placeholder={q.placeholder} onChange={e => set(q.id, e.target.value)} />
      case 'radio': case 'checkbox': return <Options q={q} ctx={ctx} name={id} />
      case 'dates': return <ApproxDates value={(v ?? {}) as Dates} onChange={x => set(q.id, x)} />
      case 'jdate': return <Calendar value={text} onChange={x => set(q.id, x)} />
      case 'money': return <MoneyInput value={v as Money | undefined} onChange={x => set(q.id, x)} label={labelOf(q, a)} />
      case 'works': return <Works value={(v ?? []) as Work[]} onChange={x => set(q.id, x)} />
      case 'files': return <Uploader category={q.category!} ctx={ctx} />
    }
  })()
  const Tag = group ? 'fieldset' : 'div'
  return (
    <Tag className={`q q-${q.type} ${err ? 'q-bad' : ''}`} data-q={q.id} aria-describedby={group ? desc : undefined}>
      {group ? <legend className="q-head">{head}</legend> : <label className="q-head" htmlFor={id}>{head}</label>}
      {q.help && <p className="q-help" id={`${id}-h`}>{q.help}</p>}
      {control}
      {auto && <p className="q-help">{auto}</p>}
      {err && <p className="q-err" id={`${id}-e`} role="alert">{err}</p>}
    </Tag>
  )
}

function Area({ value, onChange, rows = 4, ...p }: { value: string; onChange: (v: string) => void; rows?: number } & Omit<React.TextareaHTMLAttributes<HTMLTextAreaElement>, 'onChange' | 'value'>) {
  // متن کپی‌شده از PDF: ترتیب کلمه‌ها و سطرها همان لحظه درست می‌شود و متن اولیه یک کلیک فاصله دارد
  const [was, setWas] = useState<string | null>(null), [keep, setKeep] = useState(false)
  const messy = !was && !keep && tidy(value) !== value
  const paste = (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
    const raw = e.clipboardData.getData('text/plain'), neat = tidy(raw)
    if (neat === raw) return
    e.preventDefault()
    const { selectionStart: a, selectionEnd: b } = e.currentTarget, put = (t: string) => (value.slice(0, a) + t + value.slice(b)).slice(0, TEXTAREA_MAX)
    setWas(put(raw)); setKeep(false); onChange(put(neat))
  }
  return (
    <>
    <div className="area">
      <textarea {...p} className="input" rows={rows} maxLength={TEXTAREA_MAX} value={value} dir={dirOf(value)} onPaste={paste} onChange={e => { setWas(null); if (!e.target.value) setKeep(false); onChange(e.target.value) }} />
      <span className={`counter ${value.length > TEXTAREA_MAX - 100 ? 'counter-hot' : ''}`}>{fa(value.length)} / {fa(TEXTAREA_MAX)}</span>
    </div>
    {was !== null && <p className="q-help tidy" role="status">این متن از PDF کپی شده بود و ترتیب کلمه‌هایش به هم ریخته بود؛ مرتبش کردیم. یک بار بخوانیدش. <button type="button" className="link" onClick={() => { onChange(was); setWas(null); setKeep(true) }}>متن اولیه را برگردان</button></p>}
    {messy && <p className="q-help tidy">ترتیب کلمه‌ها یا سطرهای این متن به‌هم‌ریخته به نظر می‌رسد. <button type="button" className="link" onClick={() => { setWas(value); onChange(tidy(value)) }}>مرتبش کن</button></p>}
    </>
  )
}

function Options({ q, ctx, name }: { q: Question; ctx: FieldCtx; name: string }) {
  const { answers: a, set } = ctx
  const v = a[q.id], ids = Array.isArray(v) ? v as string[] : v ? [v as string] : []
  const opts = optionsOf(q, a).filter(o => !o.old || ids.includes(o.id))
  const long = opts.some(o => o.label.length > 34 || o.places)
  const full = !!q.pick && ids.length >= q.pick
  const toggle = (id: string) => {
    if (q.type === 'radio') return set(q.id, id)
    const ex = opts.find(o => o.id === id)!.exclusive
    if (ids.includes(id)) return set(q.id, ids.length > 1 ? ids.filter(x => x !== id) : undefined)
    if (ex) return set(q.id, [id])
    set(q.id, [...ids.filter(x => !opts.find(o => o.id === x)?.exclusive), id])
  }
  const otherOn = opts.some(o => o.other && ids.includes(o.id))
  return (
    <>
      <div className={`opts ${q.type === 'checkbox' && opts.length > 1 ? 'opts-multi' : ''} ${opts.some(o => o.logo) ? 'opts-brand' : ''} ${long ? 'opts-list' : ''} ${opts.length <= 4 && !long ? 'opts-few' : ''}`}>
        {opts.map((o, i) => {
          const on = ids.includes(o.id)
          // گزینه‌های «نامشخص» جای بقیه را می‌گیرند، پس حتی وقتی سقف پر است باز می‌مانند
          const off = full && !on && !o.exclusive && !(ids.length === 1 && opts.find(x => x.id === ids[0])?.exclusive)
          return (
            <label key={o.id} className="opt" data-on={on} data-off={off}>
              <input type={q.type === 'radio' ? 'radio' : 'checkbox'} name={name} checked={on} disabled={off} onChange={() => toggle(o.id)} />
              {o.logo ? <BrandIcon id={o.logo} /> : <OptionIcon name={o.icon} i={i} />}
              <span className="opt-label">{o.label}
                {o.sub && <span className="opt-sub">{o.sub}</span>}
                {o.places && <span className="opt-places"><Glyph name="tv" size={15} /><span><b>بسترهای قابل اجرا</b> {o.places}</span></span>}
              </span>
              <span className="opt-check" aria-hidden="true"><Glyph name="check" size={14} /></span>
            </label>
          )
        })}
      </div>
      {full && q.pick! > 1 && opts.length > q.pick! && <p className="q-help">سقف انتخاب پر شد. برای انتخاب دیگر، یکی را بردارید.</p>}
      {otherOn && <div className="reveal"><Area rows={2} value={(a[otherKey(q.id)] as string) ?? ''} onChange={x => set(otherKey(q.id), x)} placeholder="کوتاه توضیح دهید." aria-label={`توضیح «سایر» برای ${labelOf(q, a)}`} /></div>}
    </>
  )
}

function Chips<T extends string>({ items, value, onPick, label }: { items: [T, string][]; value?: T; onPick: (v: T) => void; label: string }) {
  return (
    <div className="chips" role="group" aria-label={label}>
      {items.map(([k, t]) => <button type="button" key={k} className="chip" aria-pressed={value === k} onClick={() => onPick(k)}>{t}</button>)}
    </div>
  )
}

function ApproxDates({ value, onChange }: { value: Dates; onChange: (v: Dates) => void }) {
  const y = today().jy
  const years = Array.from({ length: 8 }, (_, i) => y - 2 + i)
  const row = (key: 'production' | 'release', title: string) => {
    const x: Approx | undefined = value[key]
    const put = (n: Approx) => onChange({ ...value, [key]: n })
    const year = x?.year ?? y
    return (
      <div className="when">
        <div className="when-head">
          <h4>{title}</h4>
          {x?.mode !== 'unknown' && (
            <label className="when-year">سال
              <select className="select" value={year} onChange={e => put({ ...(x ?? { mode: 'season' }), year: +e.target.value })}>{years.map(n => <option key={n} value={n}>{fa(n)}</option>)}</select>
            </label>)}
        </div>
        <Chips label={`روش انتخاب ${title}`} value={x?.mode ?? 'season'} items={[['season', 'فصل'], ['month', 'ماه'], ['unknown', 'هنوز مشخص نیست']]}
          onPick={m => put(m === 'unknown' ? { mode: m } : { mode: m, year })} />
        {(!x || x.mode === 'season') && <Chips label="فصل" value={x?.season} items={Object.entries(SEASONS) as [keyof typeof SEASONS, string][]} onPick={s => put({ mode: 'season', year, season: s })} />}
        {x?.mode === 'month' && <div className="months"><Chips label="ماه" value={x.month ? String(x.month) : undefined} items={MONTHS.map((m, i) => [String(i + 1), m])} onPick={m => put({ ...x, year, month: +m, part: x.part ?? 'any' })} /></div>}
        {x?.mode === 'month' && x.month && <Chips label="بازه ماه" value={x.part} items={(Object.entries(MONTH_PARTS) as [keyof typeof MONTH_PARTS, string][]).map(([k, t]) => [k, k === 'any' ? t : `${t} ماه`])} onPick={p => put({ ...x, part: p })} />}
      </div>
    )
  }
  return <div className="whens">{row('production', 'شروع تولید')}{row('release', 'شروع انتشار')}</div>
}

function Calendar({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const now = useMemo(today, [])
  const [at, setAt] = useState(() => value ? jParse(value) : now)
  const { jy, jm } = at
  const go = (d: number) => { const m = jy * 12 + jm - 1 + d; setAt({ jy: Math.floor(m / 12), jm: m % 12 + 1, jd: 1 }) }
  const ord = (d: JDate) => d.jy * 10000 + d.jm * 100 + d.jd
  const first = jy === now.jy && jm === now.jm
  return (
    <div className="cal-wrap">
      <div className="cal">
        <div className="cal-head">
          <button type="button" className="round" onClick={() => go(-1)} disabled={first} aria-label="ماه قبل"><Glyph name="prev" /></button>
          <div className="cal-title">
            <select className="select" aria-label="ماه" value={jm} onChange={e => setAt({ jy, jm: +e.target.value, jd: 1 })}>{MONTHS.map((m, i) => <option key={m} value={i + 1} disabled={jy === now.jy && i + 1 < now.jm}>{m}</option>)}</select>
            <select className="select" aria-label="سال" value={jy} onChange={e => { const n = +e.target.value; setAt({ jy: n, jm: n === now.jy ? Math.max(jm, now.jm) : jm, jd: 1 }) }}>{[0, 1, 2, 3].map(i => now.jy + i).map(n => <option key={n} value={n}>{fa(n)}</option>)}</select>
          </div>
          <button type="button" className="round" onClick={() => go(1)} disabled={jy >= now.jy + 3 && jm === 12} aria-label="ماه بعد"><Glyph name="next" /></button>
        </div>
        <div className="cal-grid">
          {['ش', 'ی', 'د', 'س', 'چ', 'پ', 'ج'].map(d => <span key={d} className="cal-dow" aria-hidden="true">{d}</span>)}
          {Array.from({ length: monthLength(jy, jm) }, (_, i) => {
            const d = { jy, jm, jd: i + 1 }, s = jStr(d)
            return <button type="button" key={s} className="cal-day" style={i ? undefined : { gridColumnStart: weekday(d) + 1 }} disabled={ord(d) < ord(now)}
              data-today={ord(d) === ord(now)} aria-pressed={value === s} aria-label={faDate(s)} onClick={() => onChange(s)}>{fa(i + 1)}</button>
          })}
        </div>
      </div>
      <p className="cal-pick" aria-live="polite">{value ? <>مهلت: <strong>{faDate(value)}</strong></> : 'هنوز روزی انتخاب نشده است.'}</p>
    </div>
  )
}

function MoneyInput({ value, onChange, label }: { value?: Money; onChange: (v: Money | undefined) => void; label: string }) {
  const unit = value?.unit ?? 'toman'
  return (
    <div className="money">
      <input className="input input-ltr" dir="ltr" inputMode="numeric" aria-label={label} placeholder="۰" value={value?.amount ? faMoney(value.amount) : ''}
        onChange={e => onChange({ unit, amount: toLatin(e.target.value).replace(/\D/g, '').replace(/^0+/, '').slice(0, 18) })} />
      <Chips label="واحد پول" value={unit} items={Object.entries(UNITS)} onPick={u => onChange({ amount: value?.amount ?? '', unit: u })} />
    </div>
  )
}

function Works({ value, onChange }: { value: Work[]; onChange: (v: Work[]) => void }) {
  const list = value.length ? value : [{ title: '', role: '', note: '' }]
  const put = (i: number, p: Partial<Work>) => onChange(list.map((w, k) => k === i ? { ...w, ...p } : w))
  return (
    <div className="works">
      {list.map((w, i) => (
        <div className="work" key={i}>
          <input className="input" aria-label={`نام اثر ${fa(i + 1)}`} placeholder="نام اثر" maxLength={200} value={w.title} onChange={e => put(i, { title: e.target.value })} />
          <input className="input" aria-label={`نقش فرد در اثر ${fa(i + 1)}`} placeholder="نقش فرد" maxLength={120} value={w.role} onChange={e => put(i, { role: e.target.value })} />
          <input className="input" aria-label={`لینک یا توضیح اثر ${fa(i + 1)}`} placeholder="لینک یا توضیح کوتاه" maxLength={500} dir={dirOf(w.note)} value={w.note} onChange={e => put(i, { note: e.target.value })} />
          <button type="button" className="round" aria-label={`حذف اثر ${fa(i + 1)}`} disabled={list.length === 1 && !w.title && !w.role && !w.note} onClick={() => onChange(list.filter((_, k) => k !== i))}><Glyph name="trash" size={18} /></button>
        </div>
      ))}
      {list.length < MAX_WORKS && <button type="button" className="btn btn-line" onClick={() => onChange([...list, { title: '', role: '', note: '' }])}><Glyph name="plus" size={16} /> افزودن اثر</button>}
    </div>
  )
}
