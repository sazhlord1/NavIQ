import type { Grade, Score } from '@/lib/grading'
import { fa } from '@/lib/fa'

const n = (x: number) => fa(String(x).replace('.', '٫'))
const LEVEL = (l: number | null) => l === null ? 'نامشخص' : l === 1 ? 'کامل' : l ? 'متوسط' : 'ضعیف'

/** جزئیات گرید خودکار؛ فقط ادمین‌ها می‌بینند. */
export function ScoreCard({ s, auto, grade }: { s: Score; auto: Grade; grade: Grade | null }) {
  return (
    <section className="score">
      <header><h2>ارزیابی خودکار</h2><p><b>{n(s.total)}</b> از ۱۰۰</p></header>
      {s.missing.length > 0 && <p className="muted">گرید موقت است؛ {fa(s.missing.length)} مورد اطلاعات کافی ندارد.</p>}
      {grade && grade !== auto && <p className="muted">گرید خودکار {auto} بود و ادمین آن را به {grade} تغییر داده است.</p>}
      {s.criteria.map(c => (
        <details key={c.title}>
          <summary><span>{c.title}</span><span className="score-n">{n(c.score)} از {fa(c.max)}</span><progress max={c.max} value={c.score} aria-hidden="true" /></summary>
          <ul>{c.subs.map(x => <li key={x.label} data-level={String(x.level)}><div><strong>{x.label}</strong><span>{x.why}</span></div><em>{LEVEL(x.level)}<br />{x.level === null ? '؟' : n(x.max * x.level)} از {fa(x.max)}</em></li>)}</ul>
        </details>))}
      <p className="score-bonus">اطلاعات تکمیلی: {fa(s.bonus)} از ۵{s.bonusWhy.length > 0 && <span className="muted">، {s.bonusWhy.join('، ')}</span>}</p>
    </section>
  )
}
