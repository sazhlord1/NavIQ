import Link from 'next/link'
import { newTask } from '@/app/actions'
import { codeOf, type Task } from '@/lib/db'
import { fa, faDate, faDay } from '@/lib/fa'
import { progressOf, QUESTIONS, sanitize, type Option } from '@/lib/form'
import { Assign, DeleteCard, GradePicker, type Mate } from './Admin'
import { GradeBadge, OUTCOME, statusOf } from './Bits'
import { OutcomePicker } from './Forms'
import { Glyph, OptionIcon } from './Icon'

type Props = { tasks: Task[]; admin?: 'main' | 'member'; team?: Mate[]; fresh?: string[] }
type Column = { id: string; title: string; pass: (t: Task) => boolean }
const TYPES = QUESTIONS.find(q => q.id === 'q02_content_type')!.options as Option[]
const sent = (t: Task) => t.version > 0, waiting = (t: Task) => sent(t) && t.outcome === 'open' && !t.assignees?.length
const DRAFT: Column = { id: 'draft', title: 'پیش‌نویس', pass: t => !sent(t) }
const END: Column[] = [
  { id: 'success', title: 'موفق', pass: t => sent(t) && t.outcome === 'success' },
  { id: 'fail', title: 'ناموفق', pass: t => sent(t) && t.outcome === 'fail' },
]
const COLUMNS: Record<'publisher' | 'main' | 'member', Column[]> = {
  publisher: [DRAFT, { id: 'open', title: 'در جریان', pass: t => sent(t) && t.outcome === 'open' }, ...END],
  main: [{ id: 'wait', title: 'منتظر ارجاع', pass: waiting }, { id: 'open', title: 'در جریان', pass: t => sent(t) && t.outcome === 'open' && !waiting(t) }, ...END, DRAFT],
  member: [{ id: 'open', title: 'در جریان', pass: t => t.outcome === 'open' }, ...END],
}

/** بورد تسک‌ها. ناشر، ادمین اصلی و ادمین هر کدام ستون‌ها و ابزار خودشان را دارند. */
export function TaskList({ tasks, admin, team = [], fresh = [] }: Props) {
  const cols = COLUMNS[admin ?? 'publisher']
  return (
    <div className="board" style={{ '--cols': cols.length } as React.CSSProperties}>
      {cols.map(c => {
        const list = tasks.filter(c.pass)
        return (
          <section key={c.id} className={`col col-${c.id}`}>
            <header><h2>{c.title}</h2><span className="count">{fa(list.length)}</span></header>
            {list.length ? <ul>{list.map(t => <Card key={t.id} t={t} admin={admin} team={team} fresh={fresh.includes(t.id)} />)}</ul> : <p className="col-empty">هنوز تسکی نیست</p>}
            {c.id === 'draft' && !admin && <form action={newTask}><button className="dashed"><Glyph name="plus" size={16} /> تعریف تسک جدید</button></form>}
          </section>)
      })}
    </div>
  )
}

function Card({ t, admin, team, fresh }: { t: Task; admin?: Props['admin']; team: Mate[]; fresh: boolean }) {
  const type = TYPES.find(o => o.id === t.content_type), title = t.title || 'تسک بدون نام'
  const pct = t.version ? 0 : progressOf(sanitize(t.answers)).percent
  const mates = (t.assignees ?? []).map(x => ({ id: x.admin_id, name: x.admin?.name || x.admin?.email || '؟' }))
  return (
    <li className={`task ${fresh ? 'task-new' : ''}`}>
      <div className="task-top">
        <Link href={!t.version && !admin ? `/tasks/${t.id}/edit` : `/tasks/${t.id}`} className="task-title">{title}{fresh && <span className="pill pill-ok">تازه</span>}</Link>
        <OptionIcon name={type?.icon ?? 'dots'} i={Math.max(0, TYPES.findIndex(o => o.id === t.content_type))} />
      </div>
      <p>{[admin && (t.owner?.name || t.owner?.email), type?.label, t.deadline && `مهلت ${faDate(t.deadline)}`].filter(Boolean).join('، ') || 'هنوز اطلاعاتی ثبت نشده'}</p>
      {!t.version && <span className="task-pct"><progress max={100} value={pct} aria-label="پیشرفت" /> ٪{fa(pct)}</span>}
      {t.version > 0 && (
        <div className="task-tags">
          {admin ? <GradePicker key={t.grade} id={t.id} value={t.grade} title={title} /> : <GradeBadge grade={t.grade} />}
          {!admin && t.outcome === 'open' && <span className={`pill ${mates.length ? 'pill-ok' : 'pill-amber'}`}>{statusOf(t)}</span>}
          {admin && t.delivery === 'failed' && <span className="pill pill-red" title={t.delivery_error ?? ''}>به تلگرام نرسیده</span>}
        </div>)}
      {admin === 'main' && t.version > 0 && (
        <div className="task-team">
          <Assign id={t.id} title={title} team={team} chosen={mates.map(m => m.id)} />
          {mates.length > 0 && <span className="avatars">{mates.map(m => <span key={m.id} className="avatar" title={m.name}>{m.name.slice(0, 1)}<i className="sr">{m.name}</i></span>)}</span>}
        </div>)}
      <div className="task-foot">
        <span className="task-code" dir="ltr">{codeOf(t)}</span><span>{faDay(t.sent_at ?? t.created_at)}</span>
        {t.version > 0 && (admin ? <span className={`outcome outcome-${t.outcome}`}>{OUTCOME[t.outcome]}</span> : <OutcomePicker key={t.outcome} id={t.id} value={t.outcome} title={title} />)}
      </div>
      <div className="task-tools">
        <Link className="btn btn-quiet btn-small" href={`/tasks/${t.id}/edit`}><Glyph name="pencil" size={16} /> ویرایش<span className="sr"> {title}</span></Link>
        {admin === 'main' && <DeleteCard id={t.id} title={title} code={codeOf(t)} />}
      </div>
    </li>
  )
}
