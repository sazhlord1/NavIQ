import Link from 'next/link'
import { notFound } from 'next/navigation'
import { GradeBadge, OUTCOME, Timeline } from '@/components/Bits'
import { DeleteDraft, OutcomePicker, Retry } from '@/components/Forms'
import { Glyph } from '@/components/Icon'
import { Summary } from '@/components/Summary'
import { TopBar } from '@/components/TopBar'
import { requireUser, taskFor } from '@/lib/auth'
import { codeOf, listActivity, listFiles, listSubmissions } from '@/lib/db'
import { fa, faDateTime } from '@/lib/fa'
import { sanitize } from '@/lib/form'

export const maxDuration = 60

export default async function TaskPage({ params }: { params: Promise<{ id: string }> }) {
  const u = await requireUser(), t = await taskFor(u, (await params).id, 'read')
  if (!t) notFound()
  const [files, history, subs] = await Promise.all([listFiles(t.id), listActivity({ taskId: t.id }), listSubmissions(t.id)])
  const mine = t.owner_id === u.id, title = t.title || 'تسک بدون نام'
  const dirty = t.version > 0 && t.sent_at && +new Date(t.updated_at) - +new Date(t.sent_at) > 1000
  return (
    <>
      <TopBar user={u} area={mine ? 'publisher' : 'admin'} />
      <main className="page page-task">
        <Link className="link crumb" href={mine ? '/tasks' : '/admin/tasks'}><Glyph name="prev" size={16} /> {mine ? 'تسک‌های قبلی' : 'همه تسک‌ها'}</Link>
        <div className="page-head">
          <div><h1>{title}</h1><p className="muted">{codeOf(t)}{t.version > 1 && `، نسخه ${fa(t.version)}`}{t.sent_at && `، ارسال ${faDateTime(t.sent_at)}`}{!mine && `، ${t.owner?.name || t.owner?.email}`}</p></div>
          {t.version > 0 && <GradeBadge grade={t.grade} big />}
        </div>
        <div className="row actions">
          {t.version > 0 && (mine ? <OutcomePicker key={t.outcome} id={t.id} value={t.outcome} title={title} /> : <span className={`outcome outcome-${t.outcome}`}>{OUTCOME[t.outcome]}</span>)}
          {mine && <Link className={`btn ${t.version ? 'btn-line' : 'btn-go'}`} href={`/tasks/${t.id}/edit`}><Glyph name="pencil" size={18} /> {t.version ? 'ویرایش و ارسال نسخه جدید' : 'ادامه فرم'}</Link>}
          <a className="btn btn-line" href={`/api/tasks/${t.id}/export?f=pdf`}><Glyph name="download" size={18} /> PDF</a>
          <a className="btn btn-line" href={`/api/tasks/${t.id}/export?f=csv`}><Glyph name="download" size={18} /> CSV</a>
          {!mine && <a className="btn btn-line" href={`/api/tasks/${t.id}/export?f=json`}><Glyph name="download" size={18} /> JSON</a>}
          {mine && !t.version && <DeleteDraft id={t.id} title={title} />}
        </div>
        {t.version > 0 && t.delivery !== 'ok' && <div className="note note-bad"><strong>این بریف به تلگرام طراح نرسیده است</strong>{t.delivery_error && <span>{t.delivery_error}</span>}<div className="row"><Retry id={t.id} /></div></div>}
        {dirty && <div className="note"><strong>بعد از آخرین ارسال، پاسخ‌ها تغییر کرده‌اند</strong><span>طراح هنوز نسخه {fa(t.version)} را دارد. اینجا همان نسخه را می‌بینید.</span></div>}
        <div className="cols">
          <Summary answers={sanitize(subs[0]?.answers ?? t.answers)} files={files.map(f => ({ id: f.id, category: f.category, name: f.name, size: f.size, url: `/d/${f.download_token}` }))} />
          <aside><h2>تاریخچه</h2><Timeline items={history} link={false} /></aside>
        </div>
      </main>
    </>
  )
}
