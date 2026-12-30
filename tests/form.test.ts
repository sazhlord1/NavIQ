import assert from 'node:assert/strict'
import { test } from 'node:test'
import { toCsv, toJson, type Brief } from '../src/lib/export'
import { errorsIn, isVisible, optionsOf, progressOf, QUESTIONS, REQUIRED_IDS, sanitize, SECTIONS, visibleScreens, type Answers } from '../src/lib/form'
import { PDF_SECTIONS, toPdf } from '../src/lib/pdf'
import { MASCOTS } from '../src/lib/art'
import { SAMPLE } from './sample'
import { tidy } from '../src/lib/tidy'
import { completeness } from '../src/lib/complete'

const q = (id: string) => QUESTIONS.find(x => x.id === id)!
const brief = (answers: Answers): Brief => ({ code: 'NQ-1', projectId: 'p', title: 'نمونه', version: 1, owner: 'ناشر', createdAt: '2026-12-29T00:00:00Z', sentAt: null, answers, files: [], percent: 70 })

test('۱۳ دسته با ترتیب مصوب', () => assert.deepEqual(SECTIONS.map(s => s.title), [
  'اطلاعات اصلی پروژه', 'وضعیت اجرایی و زمان‌بندی', 'مزیت رقابتی', 'مخاطبان هدف', 'پلتفرم‌های انتشار', 'عوامل اصلی و سوابق', 'فرصت‌های اسپانسری',
  'پیشنهادهای اسپانسری و اطلاعات مالی', 'حقوق و مجوزهای انتشار', 'آخرین مهلت تحویل پروپوزال', 'راه‌های ارتباطی', 'فایل‌ها و مستندات موجود', 'موارد اختیاری']))
test('دقیقاً ۲۵ سؤال اجباری و شناسه‌های یکتا', () => {
  assert.equal(REQUIRED_IDS.length, 25); assert.equal(new Set(QUESTIONS.map(x => x.id)).size, QUESTIONS.length); assert.ok(q('q22_creative').required)
})
test('تعداد گزینه‌ها', () => { for (const id of ['q09_episodes', 'q15_audience', 'q16_age']) assert.equal(optionsOf(q(id), {}).length, 4, id); assert.equal(optionsOf(q('q08_duration'), {}).length, 5); assert.equal(optionsOf(q('q17_market'), {}).length, 5) })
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

const MIN = Object.fromEntries(Object.entries(SAMPLE).filter(([k]) => QUESTIONS.some(x => x.required && k.startsWith(x.id))))
test('درصد تکمیل: خالی ۰، حداقلی کمتر از نمونه، فرم کامل ۱۰۰', () => {
  const long = 'کلمه '.repeat(30), files = (['brand', 'images', 'trailer', 'works', 'analytics'] as const).map(category => ({ category }))
  const full: Answers = { ...SAMPLE, q06_intro: long, q13_edge: long, q12_dependency: 'yes', q18_vod: ['filimo'], q18_social: ['youtube'], m_need_status: 'exact', m_multi: 'yes', m_support_note: 'x', s_limits: 'x', r_permits: 'x', r_limits: 'x',
    p_channel_name: 'x', p_channel_owner: 'x', p_stats: 'x', p_similar: 'x', p_repost: 'x', c_people: 'x', c_success: 'x' }
  const r = [completeness({}, []), completeness(sanitize(MIN), []), completeness(sanitize(SAMPLE), []), completeness(sanitize(full), files)]
  console.log('      درصدها:', r.map(x => x.percent).join(' | '))
  assert.equal(r[0].percent, 0); assert.ok(r[1].percent < r[2].percent && r[2].percent < 100); assert.deepEqual(r[3].parts.flatMap(p => [...p.missing, ...p.partial]), []); assert.equal(r[3].percent, 100)
})
test('درصد تکمیل فقط اطلاعات را می‌سنجد: پاسخ منفی کمبود نیست، «نامشخص» هست', () => {
  const at = (x: Answers) => completeness(sanitize({ ...SAMPLE, ...x }), []).percent
  assert.equal(at({ q12_dependency: 'no' }), at({ q12_dependency: 'yes' })); assert.equal(at({ m_funding: 'none' , m_funded: undefined }) > 0, true)
  assert.ok(at({ q08_duration: 'unknown' }) < at({})); assert.equal(at({ m_packages: 'x', q15_note: 'x', x_tips: 'x' }), at({}))
})
test('اهمیت پروژه فقط با اجازه: سؤال، خطا، CSV و PDF', () => {
  const no = sanitize({ ...SAMPLE, z_priority: 'A' }), yes = sanitize({ ...SAMPLE, can_rank: 'yes', z_priority: 'A', z_priority_note: 'کمپین نوروز' })
  assert.ok(!visibleScreens(no).some(s => s.screen.id === 'priority')); assert.ok(!toCsv(brief(no)).toString().includes('z_priority')); assert.deepEqual(errorsIn(QUESTIONS, no), {})
  assert.equal(visibleScreens(yes).at(-1)!.screen.id, 'priority'); assert.ok(toCsv(brief(yes)).toString().includes('خیلی زیاد (A)')); assert.ok(errorsIn(QUESTIONS, sanitize({ ...SAMPLE, can_rank: 'yes' })).z_priority)
  assert.equal(completeness(yes, []).percent, completeness(no, []).percent)
})
test('جایگاه‌های اسپانسری سقف ندارند', () => { const all = optionsOf(q('q22_creative'), {}).map(o => o.id); assert.equal(all.length, 6); assert.deepEqual(sanitize({ q22_creative: all }).q22_creative, all) })
test('گزینه‌های تازه: نوع حمایت، پلتفرم مشخص، بازار بدون جغرافیا', () => {
  assert.equal(isVisible(q('m_support_note'), { m_support: ['cash'] }), false); assert.ok(isVisible(q('m_support_note'), { m_support: ['service'] }))
  assert.ok(isVisible(q('q18_vod'), { q18_platforms: ['vod'] })); assert.deepEqual(sanitize({ q17_market: ['iran', 'anywhere'] }).q17_market, ['anywhere'])
  assert.ok(errorsIn(QUESTIONS, sanitize({ ...SAMPLE, q14_viral: ['other'] })).q14_viral)
})

test('متن کپی‌شده از PDF: ترتیب و پیوستگی درست می‌شود، متن سالم دست نمی‌خورد', () => {
  const bad = 'تواند می که است فیلمی قاتل سوپ\nو لوکیشن محدود تعداد با\nبه و شود ساخته اصلی های شخصیت\nقابلیت تولید نظر از دلیل، همین\n. دارد مناسبی کنترل\nو است رستوران اصلی لوکیشن\nهمان در اتفاقات از مهمی بخش\n. دهد می رخ محیط'
  assert.equal(tidy(bad), 'سوپ قاتل فیلمی است که می تواند با تعداد محدود لوکیشن و شخصیت های اصلی ساخته شود و به همین دلیل، از نظر تولید قابلیت کنترل مناسبی دارد. لوکیشن اصلی رستوران است و بخش مهمی از اتفاقات در همان محیط رخ می دهد.')
  assert.equal(tidy('این فیلم درباره آشپزی است که در\nرستوران خودش گیر افتاده و باید از\nدست مامورها فرار کند.'), 'این فیلم درباره آشپزی است که در رستوران خودش گیر افتاده و باید از دست مامورها فرار کند.')
  for (const ok of ['مرحله اول، بازیگران: ۲ میلیارد\nمرحله دوم، فیلم‌برداری: ۳ میلیارد\nمرحله سوم، تدوین: ۱ میلیارد', 'سارا احمدی، بازیگر\nعلی رضایی، مجری', '', ...QUESTIONS.flatMap(x => [x.help, x.placeholder, ...optionsOf(x, {}).flatMap(o => [o.sub, o.places])]).filter(x => x !== undefined)]) assert.equal(tidy(ok), ok)
})

test('«در حال بررسی» از فرم رفته ولی در بریف‌های قبلی می‌ماند؛ باکس پکیج همیشه دیده می‌شود', () => {
  assert.deepEqual(optionsOf(q('m_need_status'), {}).filter(o => !o.old).map(o => o.id), ['exact', 'estimate', 'unknown'])
  const old = sanitize({ m_need_status: 'reviewing', m_need: { amount: 5, unit: 'toman' } }); assert.equal(old.m_need_status, 'reviewing'); assert.ok(isVisible(q('m_need'), old))
  for (const s of [undefined, 'exact', 'estimate', 'unknown']) assert.ok(isVisible(q('m_packages'), s ? { m_need_status: s } : {}))
})
