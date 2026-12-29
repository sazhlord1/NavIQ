import Link from 'next/link'
import { codeOf, type Task } from '@/lib/db'
import { fa, faDate, faDay } from '@/lib/fa'
import { progressOf, QUESTIONS, sanitize, type Option } from '@/lib/form'
import { GradeBadge, OUTCOME, statusOf } from './Bits'
import { OutcomePicker } from './Forms'
import { OptionIcon } from './Icon'

const TYPES = QUESTIONS.find(q => q.id === 'q02_content_type')!.options as Option[]

export function TaskList({ tasks, admin }: { tasks: Task[]; admin?: boolean }) {
  return (
    <ul className="tasks">
      {tasks.map(t => {
        const i = Math.max(0, TYPES.findIndex(o => o.id === t.content_type)), type = TYPES.find(o => o.id === t.content_type)
        const title = t.title || 'تسک بدون نام'
        return (
          <li key={t.id} className="task">
            <OptionIcon name={type?.icon ?? 'dots'} i={i} />
            <div className="task-main">
              <Link href={!t.version && !admin ? `/tasks/${t.id}/edit` : `/tasks/${t.id}`} className="task-title">{title}</Link>
              <p>{[admin && (t.owner?.name || t.owner?.email), codeOf(t), type?.label, t.sent_at ? `ارسال: ${faDay(t.sent_at)}` : `ساخت: ${faDay(t.created_at)}`, t.deadline && `مهلت: ${faDate(t.deadline)}`].filter(Boolean).join('، ')}</p>
            </div>
            {t.version ? <GradeBadge grade={t.grade} /> : <span className="task-pct"><progress max={100} value={progressOf(sanitize(t.answers)).percent} aria-label="پیشرفت" /> ٪{fa(progressOf(sanitize(t.answers)).percent)}</span>}
            {!t.version || t.delivery !== 'ok' ? <span className={`state ${t.delivery === 'failed' ? 'state-bad' : ''}`}>{statusOf(t)}</span> : null}
            {t.version > 0 && (admin ? <span className={`outcome outcome-${t.outcome}`}>{OUTCOME[t.outcome]}</span> : <OutcomePicker key={t.outcome} id={t.id} value={t.outcome} title={title} />)}
          </li>)
      })}
    </ul>
  )
}
