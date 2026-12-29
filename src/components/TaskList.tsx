import Link from 'next/link'
import { codeOf, type Task } from '@/lib/db'
import { fa, faDate, faDay } from '@/lib/fa'
import { progressOf, QUESTIONS, sanitize, type Option } from '@/lib/form'
import { newTask } from '@/app/actions'
import { GradeBadge, OUTCOME, statusOf } from './Bits'
import { OutcomePicker } from './Forms'
import { Glyph, OptionIcon } from './Icon'

const TYPES = QUESTIONS.find(q => q.id === 'q02_content_type')!.options as Option[]
const COLUMNS: { id: string; title: string; pass: (t: Task) => boolean }[] = [
  { id: 'draft', title: 'پیش‌نویس', pass: t => !t.version },
  { id: 'open', title: 'در جریان', pass: t => t.version > 0 && t.outcome === 'open' },
  { id: 'success', title: 'موفق', pass: t => t.version > 0 && t.outcome === 'success' },
  { id: 'fail', title: 'ناموفق', pass: t => t.version > 0 && t.outcome === 'fail' },
]

/** بورد تسک‌ها. با عوض‌کردن نتیجه، کارت به ستون خودش می‌رود. */
export function TaskList({ tasks, admin }: { tasks: Task[]; admin?: boolean }) {
  return (
    <div className="board">
      {COLUMNS.map(c => {
        const list = tasks.filter(c.pass)
        return (
          <section key={c.id} className={`col col-${c.id}`}>
            <header><h2>{c.title}</h2><span className="count">{fa(list.length)}</span></header>
            {list.length ? <ul>{list.map(t => <Card key={t.id} t={t} admin={admin} />)}</ul> : <p className="col-empty">هنوز تسکی نیست</p>}
            {c.id === 'draft' && !admin && <form action={newTask}><button className="dashed"><Glyph name="plus" size={16} /> تعریف تسک جدید</button></form>}
          </section>)
      })}
    </div>
  )
}

function Card({ t, admin }: { t: Task; admin?: boolean }) {
  const type = TYPES.find(o => o.id === t.content_type), title = t.title || 'تسک بدون نام'
  const pct = t.version ? 0 : progressOf(sanitize(t.answers)).percent
  return (
    <li className="task">
      <div className="task-top">
        <Link href={!t.version && !admin ? `/tasks/${t.id}/edit` : `/tasks/${t.id}`} className="task-title">{title}</Link>
        <OptionIcon name={type?.icon ?? 'dots'} i={Math.max(0, TYPES.findIndex(o => o.id === t.content_type))} />
      </div>
      <p>{[admin && (t.owner?.name || t.owner?.email), type?.label, t.deadline && `مهلت ${faDate(t.deadline)}`].filter(Boolean).join('، ') || 'هنوز اطلاعاتی ثبت نشده'}</p>
      {!t.version && <span className="task-pct"><progress max={100} value={pct} aria-label="پیشرفت" /> ٪{fa(pct)}</span>}
      {t.version > 0 && <div className="task-tags"><GradeBadge grade={t.grade} />{t.delivery !== 'ok' && <span className={`pill ${t.delivery === 'failed' ? 'pill-red' : 'pill-amber'}`}>{statusOf(t)}</span>}</div>}
      <div className="task-foot">
        <span className="task-code" dir="ltr">{codeOf(t)}</span><span>{faDay(t.sent_at ?? t.created_at)}</span>
        {t.version > 0 && (admin ? <span className={`outcome outcome-${t.outcome}`}>{OUTCOME[t.outcome]}</span> : <OutcomePicker key={t.outcome} id={t.id} value={t.outcome} title={title} />)}
      </div>
    </li>
  )
}
