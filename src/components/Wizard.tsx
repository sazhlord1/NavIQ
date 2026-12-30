'use client'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useCallback, useEffect, useMemo, useRef, useState, useTransition } from 'react'
import { cancelForm, submitTask, type SubmitResult } from '@/app/actions'
import { fa } from '@/lib/fa'
import { answerText, errorsIn, isVisible, labelOf, linksKey, normalize, progressOf, QUESTIONS, SECTIONS, visibleScreens, type Answers, type Value } from '@/lib/form'
import { Confirm } from './Confirm'
import { Field, type FieldCtx } from './Fields'
import { Glyph } from './Icon'
import { Logo } from './Logo'
import { Bead, Mascot, type Pose } from './Mascot'
import { Summary } from './Summary'
import type { UFile } from './Uploader'

const POSES: Pose[] = ['wave', 'idle', 'cheer', 'wave', 'idle', 'walk', 'cheer', 'idle', 'idle', 'cheer', 'wave', 'walk', 'cheer']
const REVIEW = 'review'
type Save = 'idle' | 'saving' | 'saved' | 'offline' | 'auth' | 'conflict' | 'gone'

export function Wizard({ taskId, initial, screen: startAt, files: initialFiles, version, updatedAt, mine, owner, rev }: { taskId: string; initial: Answers; screen: string | null; files: UFile[]; version: number; updatedAt: string; mine: boolean; owner: string; rev: string }) {
  const [answers, setAnswers] = useState<Answers>(initial)
  const [files, setFiles] = useState(initialFiles)
  const [at, setAt] = useState(startAt ?? SECTIONS[0].screens[0].id)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [save, setSave] = useState<Save>('idle')
  const [result, setResult] = useState<SubmitResult | null>(null)
  const [sending, send] = useTransition()
  const [steps, setSteps] = useState(false)
  const main = useRef<HTMLElement>(null), router = useRouter()
  const [session] = useState(() => `${Date.now().toString(36)}${Math.random().toString(36).slice(2)}`)
  const area = mine ? 'publisher' : 'admin', exit = mine ? '/' : '/admin/tasks'

  const screens = useMemo(() => visibleScreens(answers), [answers])
  const found = screens.findIndex(s => s.screen.id === at)
  const review = at === REVIEW
  const index = review ? screens.length : Math.max(0, found)
  const cur = screens[Math.min(index, screens.length - 1)]
  const progress = useMemo(() => progressOf(answers), [answers])

  /* ---- ذخیره: اول روی همین دستگاه، بعد روی سرور؛ قطع اینترنت چیزی را از بین نمی‌برد ---- */
  const key = `naviq:${taskId}`
  const live = useRef({ answers, at, dirty: false, stop: false }), timer = useRef<ReturnType<typeof setTimeout>>(undefined), busy = useRef<Promise<void>>(Promise.resolve())
  live.current.answers = answers; live.current.at = at
  const flush = useCallback((): Promise<void> => {
    clearTimeout(timer.current)
    busy.current = busy.current.then(async () => {
      if (!live.current.dirty || live.current.stop) return
      live.current.dirty = false; setSave('saving')
      const r = await fetch(`/api/tasks/${taskId}`, { method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ answers: live.current.answers, screen: live.current.at, base: rev, session }), signal: AbortSignal.timeout(20_000) }).catch(() => null)
      if (r?.ok) { if (!live.current.dirty) try { localStorage.removeItem(key) } catch {} setSave('saved'); return }
      live.current.dirty = true
      const over = r?.status === 409 || r?.status === 404
      if (over) { live.current.stop = true; if (r.status === 404) try { localStorage.removeItem(key) } catch {} }
      setSave(r?.status === 401 ? 'auth' : r?.status === 409 ? 'conflict' : r?.status === 404 ? 'gone' : 'offline')
      if (r?.status !== 401 && !over && !live.current.stop) timer.current = setTimeout(() => void flush(), 8000)
    })
    return busy.current
  }, [taskId, key, rev, session])
  const touch = useCallback((a: Answers) => {
    live.current.dirty = true
    try { localStorage.setItem(key, JSON.stringify({ a, t: Date.now(), b: [rev, session] })) } catch {}
    clearTimeout(timer.current); timer.current = setTimeout(() => void flush(), 900)
  }, [flush, key, rev, session])

  useEffect(() => {
    try {
      const l = JSON.parse(localStorage.getItem(key) ?? 'null') as { a: Answers; t: number; b?: string[] } | null
      if (l && (l.b ? l.b.includes(rev) : l.t > +new Date(updatedAt))) { const a = { ...l.a, can_rank: initial.can_rank }; setAnswers(a); live.current.answers = a; live.current.dirty = true; void flush() } else localStorage.removeItem(key)
    } catch {}
    const online = () => void flush()
    const warn = (e: BeforeUnloadEvent) => { if (live.current.dirty && !live.current.stop) { void flush(); e.preventDefault() } }
    addEventListener('online', online); addEventListener('beforeunload', warn)
    return () => { removeEventListener('online', online); removeEventListener('beforeunload', warn); if (live.current.dirty) void flush() }
  }, [key, updatedAt, rev, flush, initial.can_rank])

  const set = useCallback((k: string, v: Value) => {
    const next = normalize({ ...live.current.answers, [k]: v })
    live.current.answers = next; setAnswers(next); touch(next)
    // خطا با اولین تغییر پاک می‌شود، نه با کلیک بعدی
    setErrors(e => { const q = k.replace(/__other$/, ''); if (!e[q]) return e; const { [q]: _, ...rest } = e; return rest })
  }, [touch])

  /* ---- جابه‌جایی؛ دکمه‌ی برگشت مرورگر هم یک مرحله عقب می‌رود ---- */
  const show = useCallback((id: string, focus?: string) => {
    setAt(id); setSteps(false); live.current.at = id; live.current.dirty = true; void flush()
    requestAnimationFrame(() => {
      const el = focus && document.querySelector<HTMLElement>(`[data-q="${focus}"]`)
      if (el) { el.scrollIntoView({ block: 'center' }); el.querySelector<HTMLElement>('input,textarea,button')?.focus({ preventScroll: true }) }
      else { scrollTo({ top: 0 }); main.current?.focus({ preventScroll: true }) }
    })
  }, [flush])
  const go = (id: string, focus?: string) => { if (id !== at) history.pushState({ s: id }, ''); setErrors({}); show(id, focus) }
  useEffect(() => {
    history.replaceState({ ...history.state, s: live.current.at }, '')
    const pop = (e: PopStateEvent) => { if (e.state?.s) { setErrors({}); show(e.state.s) } }
    addEventListener('popstate', pop); return () => removeEventListener('popstate', pop)
  }, [show])

  const reveal = (e: Record<string, string>) => {
    setErrors(e)
    requestAnimationFrame(() => { const el = document.querySelector<HTMLElement>('.q-bad'); el?.scrollIntoView({ block: 'center', behavior: 'smooth' }); el?.querySelector<HTMLElement>('input,textarea,button')?.focus({ preventScroll: true }) })
  }
  const next = () => {
    const e = errorsIn(cur.screen.questions, answers)
    if (Object.keys(e).length) return reveal(e)
    go(screens[index + 1]?.screen.id ?? REVIEW)
  }
  const back = () => index > 0 && go(screens[index - 1].screen.id)
  const missing = useMemo(() => Object.keys(errorsIn(QUESTIONS, answers)), [answers])
  const jump = (qid: string) => { const s = screens.find(x => x.screen.questions.some(q => q.id === qid)); if (s) go(s.screen.id, qid) }
  const reload = () => { live.current.dirty = false; try { localStorage.removeItem(key) } catch {}; location.reload() }
  const cancel = async () => {
    // ذخیره‌ی خودکار باید قبل از حذف بایستد، وگرنه پاسخ‌ها دوباره نوشته می‌شوند
    const was = live.current.dirty
    live.current.stop = true; clearTimeout(timer.current); await busy.current
    let r = null
    try { r = await cancelForm(taskId, [rev, session]) } catch { r = { error: 'انجام نشد. اینترنت را بررسی کنید و دوباره بزنید.' } }
    if (r?.error) { live.current.stop = false; if (was || live.current.dirty) { live.current.dirty = true; void flush() } return r }
    live.current.dirty = false; try { localStorage.removeItem(key) } catch {}
    router.replace(exit)
    return r
  }
  const submit = () => send(async () => {
    live.current.dirty = true; await flush()
    if (live.current.dirty) return setResult({ status: 'error', error: 'پاسخ‌ها هنوز روی سرور ذخیره نشده‌اند. اینترنت را بررسی کنید و دوباره بزنید.' })
    try { setResult(await submitTask(taskId)); scrollTo({ top: 0 }) } catch { setResult({ status: 'error', error: 'ارسال انجام نشد. اینترنت را بررسی کنید و دوباره بزنید.' }) }
  })

  if (result?.status === 'sent') return <Done taskId={taskId} mine={mine} again={version > 0} />

  const doneSection = (i: number) => SECTIONS[i].screens.every(s => !Object.keys(errorsIn(s.questions, answers)).length)
  const firstOpen = SECTIONS.findIndex((_, i) => !doneSection(i))
  const reach = Math.max(review ? 13 : cur.sectionIndex, firstOpen < 0 ? 13 : firstOpen)
  const ctx: FieldCtx = { answers, set, errors, taskId, files, setFiles }
  const hasAny = cur.screen.questions.some(q => q.type === 'files' ? files.some(f => f.category === q.category) || answers[linksKey(q.category!)] : answerText(q, answers))
  const optional = cur.screen.optional
  const saveText = { idle: version ? 'ویرایش نسخه ارسال‌شده' : 'ذخیره خودکار روشن است', saving: 'در حال ذخیره...', saved: 'ذخیره شد', offline: 'اینترنت قطع است؛ پاسخ‌ها روی همین دستگاه مانده‌اند', auth: 'نشست شما تمام شده؛ دوباره وارد شوید', conflict: 'همین فرم جای دیگری تغییر کرده؛ تغییر آخر شما ذخیره نشد.', gone: 'این تسک حذف شده است.' }[save]

  return (
    <div className="wiz" data-area={area}>
      <header className="wiz-top">
        <Logo area={area} />
        <p className={`save save-${save}`} role="status">{saveText}{save === 'auth' && <> <a className="link" href="/login" target="_blank">ورود</a></>}{save === 'conflict' && <> <button type="button" className="link" onClick={reload}>گرفتن نسخه تازه</button></>}</p>
        <div className="wiz-exits">
        {(mine || version > 0) && <Confirm label="منصرف شدم" icon="trash" className="btn btn-quiet btn-cancel" onYes={cancel} busyText="کمی صبر کنید..." no="ادامه می‌دهم" title={version ? 'تغییرها کنار گذاشته شود؟' : 'این فرم حذف شود؟'} yes={version ? 'کنار بگذار' : 'حذف فرم'}>
          {version ? 'هر چه بعد از آخرین ارسال عوض شده پاک می‌شود و کارت به همان نسخه برمی‌گردد. خود کارت حذف نمی‌شود. فایل‌هایی که در این ویرایش پاک کرده‌اید برنمی‌گردند.' : 'همه پاسخ‌ها و فایل‌های این فرم برای همیشه پاک می‌شود. اگر می‌خواهید بعداً ادامه بدهید، «ذخیره و خروج» را بزنید.'}</Confirm>}
        <Link href={exit} className="btn btn-quiet" onClick={() => void flush()}><Glyph name="exit" /> ذخیره و خروج</Link>
        </div>
      </header>

      <nav className="path" aria-label="مراحل فرم" data-open={steps}>
        <button type="button" className="path-toggle" aria-expanded={steps} onClick={() => setSteps(!steps)}>
          <span>{review ? 'مرور و ارسال' : `مرحله ${fa(cur.sectionIndex + 1)} از ۱۳`}</span><Glyph name="down" size={16} />
        </button>
        <ol>
          {SECTIONS.map((s, i) => {
            const now = !review && i === cur.sectionIndex, done = doneSection(i) && (i < cur.sectionIndex || review || (firstOpen < 0) || i < firstOpen)
            const vis = s.screens.find(x => x.questions.some(q => isVisible(q, answers)))!
            return <li key={s.id}><button type="button" disabled={i > reach} aria-current={now ? 'step' : undefined} onClick={() => go(vis.id)} title={s.title}>
              <Bead id={s.id} color={s.color} state={now ? 'now' : done ? 'done' : 'todo'} /><span className="path-name">{s.title}</span></button></li>
          })}
        </ol>
        <div className="path-bar" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress.percent} aria-label="پیشرفت سؤال‌های اجباری"><i style={{ width: `${progress.percent}%` }} /></div>
      </nav>

      <div className="wiz-body">
        <aside className="stage" key={`stage-${review ? REVIEW : cur.section.id}`}>
          <div className="stage-art">
            <svg className="blob" viewBox="0 0 400 400" aria-hidden="true"><path d={BLOBS[(review ? 13 : cur.sectionIndex) % BLOBS.length]} /></svg>
            {review ? <Mascot id="edge" color="tomato" pose="cheer" size="100%" /> : <Mascot id={cur.section.id} color={cur.section.color} pose={POSES[cur.sectionIndex]} size="100%" />}
          </div>
          <div className="stage-text">
            <h1>{review ? version ? 'ویرایش کارت' : 'یک نگاه آخر' : cur.screen.intro ? cur.screen.title : cur.section.title}</h1>
            <p>{review ? version ? 'هر بخش را که خواستید ویرایش کنید و بعد نسخه تازه را بفرستید.' : 'اگر همه‌چیز درست است، درخواست را بفرستید.' : cur.screen.intro ?? cur.section.intro}</p>
          </div>
        </aside>

        <main ref={main} tabIndex={-1} className="ask" key={`ask-${at}`}>
          {review ? <>
            {!mine && <div className="note"><strong>در حال ویرایش بریف {owner} هستید</strong><span>ناشر این تغییرها را در پنل خودش می‌بیند.</span></div>}
            {missing.length > 0 && (
              <div className="note note-bad" role="alert">
                <strong>{fa(missing.length)} مورد اجباری مانده است:</strong>
                <ul>{missing.map(id => { const q = QUESTIONS.find(x => x.id === id)!; return <li key={id}><button type="button" className="link" onClick={() => jump(id)}>{labelOf(q, answers)}</button></li> })}</ul>
              </div>)}
            <Summary answers={answers} files={files} onEdit={id => go(id)} />
          </> : <>
            {optional && <div className="note"><strong>این بخش اختیاری است</strong><span>اگر الان اطلاعاتش را ندارید، رد شوید.</span></div>}
            {cur.screen.title && !cur.screen.intro && <h2 className="ask-title">{cur.screen.title}</h2>}
            <div className={cur.screen.id === 'files-1' ? 'ask-files' : 'ask-list'}>{cur.screen.questions.map(q => <Field key={q.id} q={q} ctx={ctx} />)}</div>
          </>}
          {result?.status === 'error' && <p className="note note-bad" role="alert">{result.error}</p>}
          {result?.status === 'invalid' && !missing.length && <p className="note note-bad" role="alert">بعضی پاسخ‌ها روی سرور کامل نیستند. صفحه را تازه کنید و دوباره بفرستید.</p>}
        </main>
      </div>

      <footer className="wiz-foot">
        <button type="button" className="btn btn-line" onClick={back} disabled={index === 0}><Glyph name="prev" /> مرحله قبل</button>
        {version > 0 && !review ? <button type="button" className="btn btn-line" onClick={() => go(REVIEW)}>رفتن به مرور و ارسال</button> : <span className="wiz-pct">٪{fa(progress.percent)} کامل شده</span>}
        {review
          ? <button type="button" className="btn btn-go" onClick={submit} disabled={sending || missing.length > 0}><Glyph name="send" /> {sending ? 'در حال ارسال...' : version ? 'ارسال نسخه جدید' : 'ارسال درخواست'}</button>
          : <button type="button" className="btn btn-go" onClick={next}>{optional && !hasAny ? 'رد کردن این بخش' : index === screens.length - 1 ? 'مرور پاسخ‌ها' : 'ادامه'} <Glyph name="next" /></button>}
      </footer>
    </div>
  )
}

function Done({ taskId, mine, again }: { taskId: string; mine: boolean; again: boolean }) {
  return (
    <main className="done" data-area={mine ? 'publisher' : 'admin'}>
      <div className="parade" aria-hidden="true">
        {(['project', 'sponsorship', 'edge', 'finance', 'contact'] as const).map((id, i) => <Mascot key={id} id={id} color={SECTIONS.find(s => s.id === id)!.color} pose="cheer" delay={i * .12} size="100%" />)}
      </div>
      <h1>{again ? 'نسخه تازه ثبت شد!' : 'درخواست شما رسید!'}</h1>
      <p>{again ? 'کارت به‌روز شد. اگر تسک به طراح ارجاع شده باشد، نسخه تازه برای او هم فرستاده می‌شود.' : 'مدیر NavIQ درخواست را می‌بیند و به طراح ارجاع می‌دهد.'}</p>
      <div className="row"><Link className="btn btn-go" href={`/tasks/${taskId}`}>دیدن تسک</Link><Link className="btn btn-line" href={mine ? '/' : '/admin/tasks'}>{mine ? 'صفحه اصلی' : 'بورد تسک‌ها'}</Link></div>
    </main>
  )
}

const BLOBS = [
  'M205 38C290 30 366 96 366 190C366 290 300 362 200 362C104 362 34 300 34 204C34 112 116 46 205 38Z',
  'M190 44C262 20 356 74 364 170C372 262 330 344 232 358C140 370 52 332 38 236C26 150 96 74 190 44Z',
  'M214 40C312 46 372 128 360 214C348 306 268 368 178 358C86 348 26 270 40 180C54 96 126 36 214 40Z',
  'M176 42C264 28 346 80 362 164C380 262 322 350 220 360C124 370 40 316 34 214C28 126 92 56 176 42Z',
]
