import Link from 'next/link'
import { newTask } from '@/app/actions'
import { codeOf, type Task } from '@/lib/db'
import { fa, faDate, faDay } from '@/lib/fa'
import { progressOf, QUESTIONS, sanitize, type Option } from '@/lib/form'
import { Assign, DeleteCard, type Mate } from './Admin'
import { OUTCOME, Percent, PriorityBadge, statusOf } from './Bits'
import { Board, StatusPicker } from './Board'
import { OutcomePicker } from './Forms'
import { Glyph, OptionIcon } from './Icon'

type Props = { tasks: Task[]; admin?: 'main' | 'member'; team?: Mate[]; fresh?: string[] }
const TYPES = QUESTIONS.find(q => q.id === 'q02_content_type')!.options as Option[]
const nameOf = (t: Task) => t.title || 'تسک بدون نام'

/** بورد تسک‌ها. ناشر، ادمین اصلی و ادمین هر کدام ابزار خودشان را روی کارت دارند؛ فقط ادمین‌ها کارت را جابه‌جا می‌کنند. */
export function TaskList({ tasks, admin, team = [], fresh = [] }: Props) {
  // پیش‌نویس هنوز فرستاده نشده؛ پایین Backlog می‌ماند
  const cards = [...tasks.filter(t => t.version), ...tasks.filter(t => !t.version)].map(t => ({
    id: t.id, status: t.version ? t.status : 'backlog' as const, title: nameOf(t), draft: !t.version, fresh: fresh.includes(t.id),
    node: <Card t={t} admin={admin} team={team} fresh={fresh.includes(t.id)} />,
  }))
  return <Board cards={cards} canMove={!!admin} foot={!admin && <form action={newTask}><button className="dashed"><Glyph name="plus" size={16} /> تعریف تسک جدید</button></form>} />
}

function Card({ t, admin, team, fresh }: { t: Task; admin?: Props['admin']; team: Mate[]; fresh: boolean }) {
  const type = TYPES.find(o => o.id === t.content_type), title = nameOf(t), sent = t.version > 0
  const pct = sent ? 0 : progressOf(sanitize(t.answers)).percent
  const mates = (t.assignees ?? []).map(x => ({ id: x.admin_id, name: x.admin?.name || x.admin?.email || '؟' }))
  return (
    <>
      <div className="task-top">
        <Link draggable={false} href={!sent && !admin ? `/tasks/${t.id}/edit` : `/tasks/${t.id}`} className="task-title">{title}{fresh && <span className="pill pill-ok">تازه</span>}</Link>
        <OptionIcon name={type?.icon ?? 'dots'} i={Math.max(0, TYPES.findIndex(o => o.id === t.content_type))} />
      </div>
      <p>{[admin && (t.owner?.name || t.owner?.email), type?.label, t.deadline && `مهلت ${faDate(t.deadline)}`].filter(Boolean).join('، ') || 'هنوز اطلاعاتی ثبت نشده'}</p>
      {!sent && <><div className="task-tags"><span className="pill">پیش‌نویس</span></div><span className="task-pct"><progress max={100} value={pct} aria-label="پیشرفت" /> ٪{fa(pct)}</span></>}
      {sent && (
        <div className="task-tags">
          <PriorityBadge value={t.priority} />
          {t.score != null && <Percent value={t.score} />}
          {admin === 'main' && !mates.length && t.status !== 'done' && <span className="pill pill-amber">منتظر ارجاع</span>}
          {!admin && t.status !== 'done' && <span className={`pill ${mates.length ? 'pill-ok' : 'pill-amber'}`}>{statusOf(t)}</span>}
          {admin && t.status === 'done' && t.outcome !== 'open' && <span className={`pill ${t.outcome === 'success' ? 'pill-ok' : 'pill-red'}`}>{OUTCOME[t.outcome]}</span>}
          {admin && t.delivery === 'failed' && <span className="pill pill-red" title={t.delivery_error ?? ''}>به تلگرام نرسیده</span>}
        </div>)}
      {admin === 'main' && sent && (
        <div className="task-team">
          <Assign id={t.id} title={title} team={team} chosen={mates.map(m => m.id)} />
          {mates.length > 0 && <span className="avatars">{mates.map(m => <span key={m.id} className="avatar" title={m.name}>{m.name.slice(0, 1)}<i className="sr">{m.name}</i></span>)}</span>}
        </div>)}
      <div className="task-foot">
        <span className="task-code" dir="ltr">{codeOf(t)}</span><span>{faDay(t.sent_at ?? t.created_at)}</span>
        {sent && (admin ? <StatusPicker id={t.id} value={t.status} title={title} /> : t.status === 'done' && <OutcomePicker key={t.outcome} id={t.id} value={t.outcome} title={title} />)}
      </div>
      <div className="task-tools">
        <Link draggable={false} className="btn btn-quiet btn-small" href={`/tasks/${t.id}/edit`}><Glyph name="pencil" size={16} /> ویرایش<span className="sr"> {title}</span></Link>
        {admin === 'main' && <DeleteCard id={t.id} title={title} code={codeOf(t)} />}
      </div>
    </>
  )
}
