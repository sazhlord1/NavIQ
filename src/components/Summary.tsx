import { answerText, FILE_CATEGORIES, isVisible, labelOf, linksKey, SECTIONS, type Answers, type FileCategory } from '@/lib/form'
import { COLORS } from '@/lib/art'
import { faSize } from '@/lib/fa'
import { Bead } from './Mascot'
import type { UFile } from './Uploader'

/** خلاصه‌ی بخش‌بندی‌شده‌ی پاسخ‌ها؛ هم در مرور آخر فرم و هم در صفحه‌ی تسک. */
export function Summary({ answers: a, files, onEdit }: { answers: Answers; files: UFile[]; onEdit?: (screen: string) => void }) {
  return (
    <div className="summary">
      {SECTIONS.map(s => {
        const qs = s.screens.flatMap(x => x.questions).filter(q => q.type !== 'files' && isVisible(q, a)).map(q => ({ q, t: answerText(q, a) }))
        const rows = qs.filter(r => r.t || r.q.required)
        const cats = s.id === 'files' ? (Object.keys(FILE_CATEGORIES) as FileCategory[]).map(c => ({ c, f: files.filter(f => f.category === c), l: (a[linksKey(c)] ?? []) as string[] })).filter(x => x.f.length || x.l.length) : []
        return (
          <section key={s.id} style={{ '--c': COLORS[s.color] } as React.CSSProperties}>
            <header><Bead id={s.id} color={s.color} state="done" /><h3>{s.title}</h3>{onEdit && <button type="button" className="link" onClick={() => onEdit(s.screens[0].id)}>ویرایش<span className="sr"> {s.title}</span></button>}</header>
            {!rows.length && !cats.length && <p className="muted">ثبت نشده</p>}
            <dl>{rows.map(({ q, t }) => <div key={q.id} className={t && t.length > 70 ? 'wide' : ''}><dt>{labelOf(q, a)}</dt><dd dir="auto" className={t ? '' : 'missing'}>{t ?? 'ثبت نشده'}</dd></div>)}
              {cats.map(({ c, f, l }) => <div key={c} className="wide"><dt>{FILE_CATEGORIES[c].title}</dt><dd>{f.map(x => <a key={x.id} href={x.url} dir="auto">{x.name} ({faSize(x.size)})</a>)}{l.map(x => <a key={x} dir="ltr" href={x} target="_blank" rel="noopener noreferrer">{x}</a>)}</dd></div>)}</dl>
          </section>
        )
      })}
    </div>
  )
}
