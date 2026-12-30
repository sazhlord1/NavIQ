import type { Completeness } from '@/lib/complete'
import { fa } from '@/lib/fa'

/** می‌گوید بریف چقدر کامل است و دقیقاً چه چیزی کم دارد. */
export function ScoreCard({ c }: { c: Completeness }) {
  const full = c.parts.filter(p => p.got === p.max)
  return (
    <section className="score">
      <header><h2>تکمیل اطلاعات</h2><p><b>٪{fa(c.percent)}</b></p></header>
      <progress max={100} value={c.percent} aria-label="درصد تکمیل اطلاعات" />
      <p className="muted">فقط مقدار اطلاعات رسیده را نشان می‌دهد، نه کیفیت یا اهمیت پروژه.</p>
      {c.parts.filter(p => p.got < p.max).map(p => (
        <details key={p.title}>
          <summary><span>{p.title}</span><span className="score-n">٪{fa(Math.round(p.got / p.max * 100))}</span><progress max={p.max} value={p.got} aria-hidden="true" /></summary>
          <ul>{p.missing.map(x => <li key={x}><strong>{x}</strong><em>ثبت نشده یا نامشخص</em></li>)}{p.partial.map(x => <li key={x} data-half><strong>{x}</strong><em>کوتاه یا ناقص</em></li>)}</ul>
        </details>))}
      {full.length > 0 && <p className="score-bonus">کامل: {full.map(p => p.title).join('، ')}</p>}
    </section>
  )
}
