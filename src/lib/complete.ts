/**
 * میزان تکمیل بودن بریف، به درصد. فقط می‌گوید چقدر از اطلاعات رسیده است؛ درباره‌ی خوبی یا اهمیت پروژه نظری نمی‌دهد.
 * هر سؤالِ دیده‌شده یک سهم دارد: اجباری ۲، اختیاری ۱. پاسخ «نامشخص» یعنی اطلاعات نرسیده و سهمی نمی‌گیرد.
 * سؤال‌هایی که نبودن جوابشان کمبود نیست (extra در form.ts) حساب نمی‌شوند.
 */
import { answerText, isVisible, labelOf, linksKey, SECTIONS, type Answers, type Dates, type FileCategory, type Question } from './form'

export type Part = { title: string; got: number; max: number; missing: string[]; partial: string[] }
export type Completeness = { v: 2; percent: number; parts: Part[] }

/** معرفی و مزیت رقابتی اگر خیلی کوتاه باشند نصفه حساب می‌شوند. */
const ENOUGH: Record<string, number> = { q06_intro: 20, q13_edge: 15 }
const words = (s: string) => s.split(/\s+/).filter(w => w.length > 1).length

function filled(q: Question, a: Answers, files: { category: FileCategory }[]): 0 | 0.5 | 1 {
  const v = a[q.id]
  if (q.type === 'files') return files.some(f => f.category === q.category) || (a[linksKey(q.category!)] as string[] | undefined)?.length ? 1 : 0
  if (q.type === 'dates') return ([(v as Dates)?.production, (v as Dates)?.release].filter(d => d && d.mode !== 'unknown').length / 2) as 0 | 0.5 | 1
  const text = answerText(q, a)
  if (!text || v === 'unknown' || (Array.isArray(v) && (v as unknown[]).every(x => x === 'unknown'))) return 0
  return ENOUGH[q.id] && words(text) < ENOUGH[q.id] ? 0.5 : 1
}

export function completeness(a: Answers, files: { category: FileCategory }[]): Completeness {
  const parts = SECTIONS.map(s => {
    const p: Part = { title: s.title, got: 0, max: 0, missing: [], partial: [] }
    for (const q of s.screens.flatMap(x => x.questions)) {
      if (q.extra || !isVisible(q, a)) continue
      const w = q.required ? 2 : 1, k = filled(q, a, files)
      p.max += w; p.got += w * k
      if (k < 1) (k ? p.partial : p.missing).push(labelOf(q, a))
    }
    return p
  }).filter(p => p.max)
  const got = parts.reduce((n, p) => n + p.got, 0), max = parts.reduce((n, p) => n + p.max, 0)
  // تا چیزی کم است، گرد کردن نباید ۱۰۰ نشان بدهد
  return { v: 2, percent: got === max ? 100 : Math.min(99, Math.round(got / max * 100)), parts }
}
