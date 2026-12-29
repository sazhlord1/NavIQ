/**
 * گرید خودکار بر اساس سند ارزیابی نوواک‌هاب: شش معیار، ۲۶ زیرمعیار، ۹۵ امتیاز + ۵ امتیاز اطلاعات تکمیلی.
 * سقف امتیازها و مرز گریدها عیناً از سند است و نباید بدون هماهنگی عوض شود.
 * هر زیرمعیار یکی از چهار حالت سند را می‌گیرد: ۱ کامل، ۰٫۵ متوسط، ۰ ضعیف، null نامشخص (بدون امتیاز، با پرچم).
 * این برآورد از روی شواهد فرم است، نه قضاوت کیفی؛ ادمین همیشه می‌تواند گرید را عوض کند.
 */
import { FILE_CATEGORIES, linksKey, type Answers, type Dates, type FileCategory, type Money, type Work } from './form'
import { fa, jParse } from './fa'
import jalaaliDays from './days'

export type Grade = 'A' | 'B' | 'C'
export type Level = 1 | 0.5 | 0 | null
export type SubScore = { label: string; max: number; level: Level; why: string }
export type Criterion = { title: string; max: number; score: number; subs: SubScore[] }
export type Score = { total: number; grade: Grade; bonus: number; bonusWhy: string[]; criteria: Criterion[]; missing: string[] }

export const gradeOf = (total: number): Grade => total >= 80 ? 'A' : total >= 55 ? 'B' : 'C'

const text = (a: Answers, k: string) => typeof a[k] === 'string' ? (a[k] as string).trim() : ''
const list = (a: Answers, k: string) => Array.isArray(a[k]) ? a[k] as string[] : []
const words = (s: string) => s.split(/\s+/).filter(w => w.length > 1).length
const proof = (s: string) => /[\d۰-۹]|https?:|www\.|\.(com|ir)\b/i.test(s)
const step = (n: number, full: number, half: number): Level => n >= full ? 1 : n >= half ? 0.5 : 0

export function autoGrade(a: Answers, files: { category: FileCategory }[], sentAt: Date = new Date()): Score {
  const cats = (Object.keys(FILE_CATEGORIES) as FileCategory[]).filter(c => files.some(f => f.category === c) || list(a, linksKey(c)).length)
  const works = (Array.isArray(a.c_works) ? a.c_works as Work[] : []).filter(w => w?.title?.trim())
  const dates = (a.q11_dates ?? {}) as Dates
  const known = [dates.production, dates.release].filter(d => d && d.mode !== 'unknown').length
  const creative = list(a, 'q22_creative').filter(x => x !== 'unknown')
  const viral = list(a, 'q14_viral').filter(x => x !== 'none' && x !== 'unknown')
  const intro = words(text(a, 'q06_intro')), edge = words(text(a, 'q13_edge'))
  const need = (a.m_need as Money | undefined)?.amount, funded = (a.m_funded as Money | undefined)?.amount
  const rights = [text(a, 'r_ownership'), text(a, 'r_permits')].filter(Boolean).length
  const limits = !!(text(a, 'r_limits') || text(a, 's_limits'))
  const stats = text(a, 'p_stats'), success = text(a, 'c_success'), people = text(a, 'c_people')
  const places = [...list(a, 'q18_vod'), ...list(a, 'q18_social'), ...list(a, 'q18_podcast')].length + (text(a, 'q18_tv') ? 1 : 0) + (text(a, 'q18_site') ? 1 : 0)
  const channel = !!(text(a, 'p_channel_link') || text(a, 'p_channel_name'))
  const early = ['idea', 'writing'].includes(text(a, 'q10_stage'))
  const days = text(a, 'q_deadline') ? jalaaliDays(jParse(text(a, 'q_deadline')), sentAt) : null
  const s = (label: string, max: number, level: Level, why: string): SubScore => ({ label, max, level, why })

  const raw: [string, SubScore[]][] = [
    ['تکمیل اطلاعات و محتوای پروژه', [
      s('معرفی، ساختار و فرمت پروژه', 5, step(intro, 25, 8), intro >= 25 ? 'معرفی کامل است.' : `معرفی ${fa(intro)} کلمه است و جای توضیح بیشتر دارد.`),
      s('وضعیت اجرایی و زمان‌بندی', 5, known === 2 ? 1 : known === 1 ? 0.5 : null, known === 2 ? 'زمان تولید و انتشار مشخص است.' : known ? 'فقط یکی از دو زمان مشخص است.' : 'زمان تولید و انتشار هنوز مشخص نیست.'),
      s('مزیت رقابتی و مخاطب هدف', 5, step(edge, 20, 7), edge >= 20 ? 'مزیت رقابتی توضیح داده شده است.' : 'مزیت رقابتی کوتاه توضیح داده شده است.'),
      s('پلتفرم انتشار و برنامه انتشار', 3, places || channel ? 1 : 0.5, places || channel ? 'پلتفرم یا کانال دقیق مشخص است.' : 'فقط نوع پلتفرم گفته شده، نه نام آن.'),
      s('عوامل اصلی و سوابق', 3, works.length > 1 || (works.length && people) ? 1 : works.length || people ? 0.5 : null, works.length || people ? `${fa(works.length)} اثر ثبت شده است.` : 'اثر یا عامل دیگری ثبت نشده است.'),
      s('حقوق و مجوزهای انتشار', 1, rights === 2 ? 1 : rights || list(a, 'q04_yt_rights').length ? 0.5 : null, rights ? 'درباره حقوق توضیح داده شده است.' : 'مالکیت و مجوز انتشار ثبت نشده است.'),
      s('فایل‌ها و مستندات پایه', 2, cats.length > 1 ? 1 : cats.length ? 0.5 : null, cats.length ? `در ${fa(cats.length)} دسته فایل یا لینک هست.` : 'فایل یا لینکی ثبت نشده است.'),
    ]],
    ['آمادگی پیشنهادهای اسپانسری و پروپوزال', [
      s('فرصت‌های اسپانسری و جایگاه‌های قابل اجرا', 6, creative.length >= 3 ? 1 : creative.length ? 0.5 : null, creative.length ? `${fa(creative.length)} ظرفیت همکاری انتخاب شده است.` : 'ظرفیت همکاری هنوز مشخص نیست.'),
      s('سطوح همکاری و پکیج‌ها', 4, text(a, 'm_multi') && text(a, 'm_multi') !== 'unknown' && list(a, 'm_support').length ? 0.5 : null, 'پکیج‌ها را تیم داخلی طراحی می‌کند؛ از فرم فقط شکل همکاری معلوم می‌شود.'),
      s('ارزش پیشنهادی برای اسپانسر', 3, edge >= 20 && viral.length ? 1 : edge >= 7 || viral.length ? 0.5 : 0, viral.length ? 'عامل جذابیت برای مخاطب مشخص است.' : 'عامل جذابیت مشخصی ثبت نشده است.'),
      s('مبلغ یا ساختار مالی پیشنهادها', 3, need ? text(a, 'm_need_status') === 'exact' ? 1 : 0.5 : null, need ? 'مبلغ موردنیاز ثبت شده است.' : 'مبلغ موردنیاز ثبت نشده است.'),
      s('امکان اجرا و تعهدات تبلیغاتی', 3, limits ? early ? 0.5 : 1 : null, limits ? 'محدودیت‌ها و تعهدها گفته شده است.' : 'محدودیت یا تعهد تبلیغاتی ثبت نشده است.'),
    ]],
    ['پتانسیل مالی و ارزش تجاری', [
      (() => {
        const n = [['direct', 'in_content', 'indirect'].some(x => creative.includes(x)), list(a, 'q05_genre').some(x => ['comedy', 'lifestyle', 'fun', 'sport', 'music', 'social'].includes(x)), list(a, 'q18_platforms').some(x => ['tv', 'vod', 'social'].includes(x))].filter(Boolean).length
        return s('تناسب پروژه با دسته‌های تجاری و برندها', 5, n === 3 ? 1 : n ? 0.5 : null, n === 3 ? 'موضوع، پلتفرم و جای محصول با همکاری برند می‌خواند.' : 'تناسب با برندها فقط در بخشی از پاسخ‌ها دیده می‌شود.')
      })(),
      s('جذابیت و تمایز ایده برای بازار', 5, edge >= 20 && viral.length > 1 ? 1 : edge >= 7 || viral.length ? 0.5 : 0, `${fa(viral.length)} عامل جلب توجه انتخاب شده است.`),
      s('تنوع و کیفیت جایگاه‌های اسپانسری', 3, creative.length >= 3 ? 1 : creative.length ? 0.5 : null, creative.length ? 'تنوع جایگاه‌ها از روی ظرفیت‌های انتخاب‌شده سنجیده شد.' : 'جایگاهی مشخص نشده است.'),
      (() => {
        const n = ['campaign', 'interactive'].filter(x => creative.includes(x)).length
        return s('امکان تعریف کمپین و Brand Activation', 3, n === 2 ? 1 : n || text(a, 's_campaign') ? 0.5 : creative.length ? 0 : null, n ? 'امکان کمپین یا فعالیت تعاملی هست.' : 'به کمپین یا فعالیت تعاملی اشاره نشده است.')
      })(),
      s('تناسب سرمایه موردنیاز با ظرفیت جذب حامی', 3, need ? funded ? 1 : 0.5 : null, need ? funded ? 'مبلغ موردنیاز و تأمین‌شده هر دو معلوم است.' : 'فقط مبلغ موردنیاز معلوم است.' : 'بدون مبلغ قابل سنجش نیست.'),
    ]],
    ['فوریت جذب اسپانسر', [
      s('نزدیکی و مشخص بودن مهلت جذب اسپانسر', 5, days == null ? null : days < 0 ? 0 : days <= 45 ? 1 : 0.5, days == null ? 'مهلتی ثبت نشده است.' : days < 0 ? 'مهلت گذشته است.' : `تا مهلت پروپوزال ${fa(days)} روز مانده بود.`),
      s('وابستگی زمان‌بندی پروژه به جذب اسپانسر', 5, ({ yes: 1, partly: 0.5, no: 0 } as Record<string, Level>)[text(a, 'q12_dependency')] ?? null, ({ yes: 'شروع پروژه به اسپانسر وابسته است.', partly: 'تا حدی وابسته است.', no: 'وابسته نیست.' } as Record<string, string>)[text(a, 'q12_dependency')] ?? 'وابستگی مشخص نیست.'),
      s('نیاز پروژه به حمایت مالی یا تجاری', 4, ({ none: 1, partial: 0.5, full: 0 } as Record<string, Level>)[text(a, 'm_funding')] ?? null, ({ none: 'سرمایه هنوز تأمین نشده است.', partial: 'بخشی از سرمایه تأمین شده است.', full: 'سرمایه کامل تأمین شده است.' } as Record<string, string>)[text(a, 'm_funding')] ?? 'وضعیت تأمین سرمایه ثبت نشده است.'),
    ]],
    ['اعتبار تیم و سوابق پروژه', [
      s('سوابق و آثار شاخص کارگردان یا تهیه‌کننده', 4, works.length >= 3 ? 1 : works.length ? 0.5 : null, works.length ? `${fa(works.length)} اثر شاخص ثبت شده است.` : 'اثر شاخصی ثبت نشده است.'),
      s('حضور عوامل و چهره‌های شناخته‌شده', 2, people ? 1 : viral.includes('celebrity') ? 0.5 : null, people ? 'نام چهره‌ها ثبت شده است.' : viral.includes('celebrity') ? 'به حضور چهره اشاره شده، ولی نامی نیست.' : 'چهره شناخته‌شده‌ای ثبت نشده است.'),
      s('نمونه‌کارهای موفق و مستند', 4, success ? proof(success) ? 1 : 0.5 : null, success ? proof(success) ? 'نمونه موفق با عدد یا لینک ثبت شده است.' : 'نمونه موفق بدون عدد یا لینک است.' : 'نمونه موفقی ثبت نشده است.'),
    ]],
    ['ظرفیت و دسترسی به مخاطب', [
      s('تعریف و جذابیت گروه مخاطب', 3, list(a, 'q15_audience').some(x => x !== 'public') ? 1 : 0.5, list(a, 'q15_audience').some(x => x !== 'public') ? 'گروه مخاطب مشخص است.' : 'مخاطب «عموم مردم» و کلی است.'),
      s('دسترسی واقعی به مخاطب از طریق پلتفرم‌ها', 3, channel ? 1 : 0.5, channel ? 'کانال یا صفحه مشخص است.' : 'کانال یا صفحه‌ای معرفی نشده است.'),
      s('آمار قابل استناد مخاطب و عملکرد', 3, (stats && proof(stats)) || cats.includes('analytics') ? 1 : stats ? 0.5 : null, stats || cats.includes('analytics') ? 'آمار مخاطب ثبت شده است.' : 'آمار مخاطب ثبت نشده است.'),
    ]],
  ]
  const criteria = raw.map(([title, subs]) => ({ title, subs, max: subs.reduce((n, x) => n + x.max, 0), score: subs.reduce((n, x) => n + x.max * (x.level ?? 0), 0) }))
  // ۵ امتیاز تکمیلی: فقط اطلاعات قابل استناد، نه تعداد فیلدهای پرشده
  const bonusWhy = ([
    [!!stats && proof(stats) && cats.includes('analytics'), 'آمار مخاطب همراه گزارش'],
    [works.length >= 3 && works.some(w => proof(w.note)), 'آثار شاخص با لینک یا آمار'],
    [rights === 2 && limits, 'اطلاعات کامل حقوق انتشار'],
    [!!success && proof(success), 'همکاری موفق قبلی با عدد یا لینک'],
    [cats.length >= 3, 'مستندات در سه دسته یا بیشتر'],
  ] as [boolean, string][]).filter(x => x[0]).map(x => x[1])
  const total = Math.min(100, criteria.reduce((n, c) => n + c.score, 0) + bonusWhy.length)
  return { total, grade: gradeOf(total), bonus: bonusWhy.length, bonusWhy, criteria, missing: criteria.flatMap(c => c.subs.filter(x => x.level === null).map(x => x.label)) }
}
