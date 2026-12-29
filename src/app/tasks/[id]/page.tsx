import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Assign, GradePicker } from '@/components/Admin'
import { ScoreCard } from '@/components/ScoreCard'
import { GradeBadge, OUTCOME, statusOf, Timeline } from '@/components/Bits'
import { DeleteDraft, OutcomePicker, Retry } from '@/components/Forms'
import { Glyph } from '@/components/Icon'
import { Summary } from '@/components/Summary'
import { Shell } from '@/components/Shell'
import { canManage, isMain, requireUser, taskFor } from '@/lib/auth'
import { codeOf, listActivity, listAdmins, listFiles, listSubmissions, readNotes } from '@/lib/db'
import { gradeOld } from '@/lib/grade'
import { fa, faDateTime } from '@/lib/fa'
import { sanitize } from '@/lib/form'

export const maxDuration = 60

export default async function TaskPage({ params }: { params: Promise<{ id: string }> }) {
  const u = await requireUser(), t = await taskFor(u, (await params).id, 'open')
  if (!t) notFound()
  const [files, history, subs] = await Promise.all([listFiles(t.id), listActivity({ taskId: t.id }), listSubmissions(t.id)])
  const manage = canManage(u, t), main = isMain(u)
  if (manage) await Promise.all([gradeOld([t]), readNotes(u.id, t.id)])
  const team = main ? (await listAdmins()).filter(a => a.active && !isMain(a)).map(a => ({ id: a.id, name: a.name, email: a.email, telegram: !!a.telegram_id })) : []
  const names = (t.assignees ?? []).map(x => x.admin?.name || x.admin?.email).filter(Boolean).join('، ')
  const mine = t.owner_id === u.id, title = t.title || 'تسک بدون نام'
  const dirty = t.version > 0 && t.sent_at && +new Date(t.updated_at) - +new Date(t.sent_at) > 1000
  return (
    <Shell user={u} area={mine && !manage ? 'publisher' : 'admin'}>
      <main className="page page-task">
        <Link className="link crumb" href={mine && !manage ? '/tasks' : '/admin/tasks'}><Glyph name="prev" size={16} /> {mine && !manage ? 'تسک‌های قبلی' : 'تسک‌ها'}</Link>
        <div className="page-head">
          <div><h1>{title}</h1><p className="muted">{codeOf(t)}{t.version > 1 && `، نسخه ${fa(t.version)}`}{t.sent_at && `، ارسال ${faDateTime(t.sent_at)}`}{!mine && `، ${t.owner?.name || t.owner?.email}`}</p></div>
          {t.version > 0 && (manage ? <GradePicker key={t.grade} id={t.id} value={t.grade} title={title} /> : <GradeBadge grade={t.grade} big />)}
        </div>
        <div className="row actions">
          {main && t.version > 0 && <Assign id={t.id} title={title} team={team} chosen={(t.assignees ?? []).map(x => x.admin_id)} />}
          {t.version > 0 && t.outcome === 'open' && <span className={`pill ${names ? 'pill-ok' : 'pill-amber'}`}>{manage ? names ? `ارجاع به ${names}` : 'منتظر ارجاع' : statusOf(t)}</span>}
          {t.version > 0 && (mine ? <OutcomePicker key={t.outcome} id={t.id} value={t.outcome} title={title} /> : <span className={`outcome outcome-${t.outcome}`}>{OUTCOME[t.outcome]}</span>)}
          {(mine || manage) && <Link className={`btn ${t.version ? 'btn-line' : 'btn-go'}`} href={`/tasks/${t.id}/edit`}><Glyph name="pencil" size={18} /> {t.version ? 'ویرایش و ارسال نسخه جدید' : mine ? 'ادامه فرم' : 'ویرایش فرم'}</Link>}
          <a className="btn btn-line" href={`/api/tasks/${t.id}/export?f=pdf`}><Glyph name="download" size={18} /> PDF</a>
          <a className="btn btn-line" href={`/api/tasks/${t.id}/export?f=csv`}><Glyph name="download" size={18} /> CSV</a>
          {!mine && <a className="btn btn-line" href={`/api/tasks/${t.id}/export?f=json`}><Glyph name="download" size={18} /> JSON</a>}
          {mine && !t.version && <DeleteDraft id={t.id} title={title} />}
        </div>
        {manage && t.version > 0 && t.delivery === 'failed' && <div className="note note-bad"><strong>این بریف به تلگرام همه نرسیده است</strong>{t.delivery_error && <span>{t.delivery_error}</span>}<div className="row"><Retry id={t.id} /></div></div>}
        {dirty && <div className="note"><strong>بعد از آخرین ارسال، پاسخ‌ها تغییر کرده‌اند</strong><span>نسخه‌ای که فرستاده شده هنوز نسخه {fa(t.version)} است. اینجا همان نسخه را می‌بینید.</span></div>}
        <div className="cols">
          <Summary answers={sanitize(subs[0]?.answers ?? t.answers)} files={files.map(f => ({ id: f.id, category: f.category, name: f.name, size: f.size, url: `/d/${f.download_token}` }))} />
          <div className="side">{manage && t.score_detail && <ScoreCard s={t.score_detail} auto={t.auto_grade!} grade={t.grade} />}<aside><h2>تاریخچه</h2><Timeline items={manage ? history : history.filter(a => !['auto_grade', 'delivery_failed'].includes(a.action))} link={false} /></aside></div>
        </div>
      </main>
    </Shell>
  )
}
