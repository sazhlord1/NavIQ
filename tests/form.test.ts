import assert from 'node:assert/strict'
import { test } from 'node:test'
import { toCsv, toJson, type Brief } from '../src/lib/export'
import { errorsIn, isVisible, optionsOf, progressOf, QUESTIONS, REQUIRED_IDS, sanitize, SECTIONS, visibleScreens, type Answers } from '../src/lib/form'
import { PDF_SECTIONS, toPdf } from '../src/lib/pdf'
import { MASCOTS } from '../src/lib/art'
import { SAMPLE } from './sample'
import { autoGrade, gradeOf } from '../src/lib/grading'

const q = (id: string) => QUESTIONS.find(x => x.id === id)!
const brief = (answers: Answers): Brief => ({ code: 'NQ-1', projectId: 'p', title: 'نمونه', version: 1, owner: 'ناشر', createdAt: '2026-12-29T00:00:00Z', sentAt: null, answers, files: [], grade: null })

test('۱۳ دسته با ترتیب مصوب', () => assert.deepEqual(SECTIONS.map(s => s.title), [
  'اطلاعات اصلی پروژه', 'وضعیت اجرایی و زمان‌بندی', 'مزیت رقابتی', 'مخاطبان هدف', 'پلتفرم‌های انتشار', 'عوامل اصلی و سوابق', 'فرصت‌های اسپانسری',
  'پیشنهادهای اسپانسری و اطلاعات مالی', 'حقوق و مجوزهای انتشار', 'آخرین مهلت تحویل پروپوزال', 'راه‌های ارتباطی', 'فایل‌ها و مستندات موجود', 'موارد اختیاری']))
test('دقیقاً ۲۵ سؤال اجباری و شناسه‌های یکتا', () => {
  assert.equal(REQUIRED_IDS.length, 25); assert.equal(new Set(QUESTIONS.map(x => x.id)).size, QUESTIONS.length); assert.ok(q('q22_creative').required)
})
test('تعداد گزینه‌ها', () => { for (const id of ['q08_duration', 'q09_episodes', 'q15_audience', 'q16_age']) assert.equal(optionsOf(q(id), {}).length, 4, id); assert.equal(optionsOf(q('q17_market'), {}).length, 5) })
test('سؤال‌های اجباری فعال در هر مسیر: ۲۲ تا ۲۵، بدون بن‌بست', () => {
  const totals: Record<string, number> = {}
  for (const type of optionsOf(q('q02_content_type'), {}).map(o => o.id)) for (const st of ['single', 'series']) {
    const a = sanitize({ ...SAMPLE, q02_content_type: type, q02_content_type__other: 'x', q07_structure: st })
    assert.deepEqual(errorsIn(QUESTIONS, a), {}, `${type}/${st}`); assert.equal(progressOf(a).percent, 100); totals[`${type === 'youtube' ? 'youtube' : 'other'}/${st}`] = progressOf(a).total
  }
  assert.deepEqual(totals, { 'other/single': 22, 'other/series': 23, 'youtube/single': 24, 'youtube/series': 25 })
})
test('پاسخ‌های اختیاری خالی مانع ثبت نیستند', () => {
  const a = Object.fromEntries(Object.entries(SAMPLE).filter(([k]) => QUESTIONS.some(x => x.required && k.startsWith(x.id))))
  assert.deepEqual(errorsIn(QUESTIONS, sanitize(a)), {})
})
test('پاسخ سؤال پنهان به خروجی نمی‌رسد', () => {
  const a = sanitize({ ...SAMPLE, q02_content_type: 'film' })
  assert.equal(isVisible(q('q03_yt_category'), a), false); assert.ok(!visibleScreens(a).some(s => s.screen.id === 'project-yt'))
  assert.ok(!toCsv(brief(a)).toString().includes('q03_yt')); assert.ok(!toJson(brief(a)).toString().includes('q03_yt'))
})
test('ورودی نامعتبر دور ریخته می‌شود', () => {
  const a = sanitize({ q02_content_type: 'hack', q14_viral: ['trend', 'unknown', 'x'], q05_genre: ['comedy', 'drama', 'sport', 'fun'], evil: 1, q06_intro: 'ا'.repeat(3000), links_brand: ['javascript:alert(1)', 'example.com/a'], q18_platforms: ['tv'], q19_main_platform: 'vod' })
  assert.deepEqual(a.q14_viral, ['unknown']); assert.equal((a.q05_genre as string[]).length, 3); assert.equal((a.q06_intro as string).length, 2000)
  assert.deepEqual(a.links_brand, ['https://example.com/a']); assert.equal(a.q19_main_platform, 'tv'); assert.ok(!('evil' in a) && !('q02_content_type' in a))
})
test('CSV برای اکسل امن است', () => { const s = toCsv(brief(sanitize({ ...SAMPLE, q13_edge: '=HYPERLINK("x")' }))).toString(); assert.ok(s.startsWith('\ufeff')); assert.ok(s.includes(`"'=HYPERLINK(""x"")"`)) })
test('همه‌ی سؤال‌ها در PDF جا دارند و همه‌ی دسته‌ها مسکات دارند', () => {
  const inPdf = new Set(PDF_SECTIONS.flatMap(s => s.ids))
  assert.deepEqual(QUESTIONS.filter(x => x.type !== 'files' && !inPdf.has(x.id)).map(x => x.id), []); assert.ok(SECTIONS.every(s => MASCOTS[s.id]))
})
test('PDF واقعی، حتی با متن خیلی بلند', async () => {
  const pdf = await toPdf(brief(sanitize({ ...SAMPLE, q06_intro: 'متن بلند '.repeat(220), r_limits: 'x'.repeat(2000) }))); assert.equal(pdf.subarray(0, 5).toString(), '%PDF-')
})

test('گرید: وزن‌ها و مرزها عیناً مطابق سند', () => {
  const s = autoGrade(sanitize(SAMPLE), [], new Date('2026-12-29'))
  assert.deepEqual(s.criteria.map(c => c.max), [24, 19, 19, 14, 10, 9]); assert.equal(s.criteria.flatMap(c => c.subs).length, 26)
  assert.deepEqual([80, 79.5, 55, 54.5].map(gradeOf), ['A', 'B', 'B', 'C'])
  assert.equal(s.total, s.criteria.reduce((n, c) => n + c.score, 0) + s.bonus)
})
test('گرید: فرم حداقلی C، نمونه B، فرم کامل و مستند A', () => {
  const at = new Date('2026-12-29'), min = Object.fromEntries(Object.entries(SAMPLE).filter(([k]) => QUESTIONS.some(x => x.required && k.startsWith(x.id))))
  const long = 'کلمه '.repeat(30)
  const full = { ...SAMPLE, q06_intro: long, q13_edge: long, q18_vod: ['filimo'], q22_creative: ['campaign', 'interactive', 'direct'], q15_audience: ['adults'], q12_dependency: 'yes', m_need_status: 'exact', m_funding: 'none', m_multi: 'yes', r_permits: 'دارد', r_limits: 'ندارد',
    p_stats: '۱۲۰ هزار دنبال‌کننده', c_people: 'نام چهره', c_success: '۲ میلیون بازدید', c_works: [1, 2, 3].map(i => ({ title: `اثر ${i}`, role: 'کارگردان', note: 'https://a.ir' })) }
  const f = (['brand', 'images', 'analytics'] as const).map(category => ({ category }))
  const r = [autoGrade(sanitize(min), [], at), autoGrade(sanitize(SAMPLE), [], at), autoGrade(sanitize(full), f, at)]
  console.log('      امتیازها:', r.map(x => `${x.total} ${x.grade}`).join(' | ')); assert.deepEqual(r.map(x => x.grade), ['C', 'B', 'A'])
})
test('گزینه‌های تازه: نوع حمایت، پلتفرم مشخص، بازار بدون جغرافیا', () => {
  assert.equal(isVisible(q('m_support_note'), { m_support: ['cash'] }), false); assert.ok(isVisible(q('m_support_note'), { m_support: ['service'] }))
  assert.ok(isVisible(q('q18_vod'), { q18_platforms: ['vod'] })); assert.deepEqual(sanitize({ q17_market: ['iran', 'anywhere'] }).q17_market, ['anywhere'])
  assert.ok(errorsIn(QUESTIONS, sanitize({ ...SAMPLE, q14_viral: ['other'] })).q14_viral)
})
