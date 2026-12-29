/** کمک‌تابع‌های فارسی: رقم، تاریخ شمسی، مبلغ. همه‌ی «امروز»ها به وقت تهران است. */
import * as jalaali from 'jalaali-js'

export const MONTHS = ['فروردین', 'اردیبهشت', 'خرداد', 'تیر', 'مرداد', 'شهریور', 'مهر', 'آبان', 'آذر', 'دی', 'بهمن', 'اسفند']
export const SEASONS = { spring: 'بهار', summer: 'تابستان', autumn: 'پاییز', winter: 'زمستان' } as const
export const MONTH_PARTS = { early: 'ابتدای', mid: 'اواسط', late: 'پایان', any: 'کل ماه / نامشخص' } as const
export const WEEKDAYS = ['شنبه', 'یکشنبه', 'دوشنبه', 'سه‌شنبه', 'چهارشنبه', 'پنجشنبه', 'جمعه']

export const fa = (x: string | number) => String(x).replace(/\d/g, d => '۰۱۲۳۴۵۶۷۸۹'[+d])
export const toLatin = (s: string) => s.replace(/[۰-۹]/g, d => String(d.charCodeAt(0) - 0x6f0)).replace(/[٠-٩]/g, d => String(d.charCodeAt(0) - 0x660))
export const faMoney = (digits: string) => fa(digits.replace(/\B(?=(\d{3})+$)/g, '٬'))

export type JDate = { jy: number; jm: number; jd: number }
export const jStr = (d: JDate) => `${d.jy}-${String(d.jm).padStart(2, '0')}-${String(d.jd).padStart(2, '0')}`
export const jParse = (s: string): JDate => { const [jy, jm, jd] = s.split('-').map(Number); return { jy, jm, jd } }
export const monthLength = (jy: number, jm: number) => jalaali.jalaaliMonthLength(jy, jm)
/** ۰ = شنبه */
export const weekday = (d: JDate) => { const g = jalaali.toGregorian(d.jy, d.jm, d.jd); return (new Date(Date.UTC(g.gy, g.gm - 1, g.gd)).getUTCDay() + 1) % 7 }

const tehran = (d: Date) => {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Tehran', year: 'numeric', month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
    .formatToParts(d).map(x => [x.type, x.value]))
  return { ...jalaali.toJalaali(+p.year, +p.month, +p.day), time: `${p.hour}:${p.minute}` }
}
export const today = (): JDate => { const { jy, jm, jd } = tehran(new Date()); return { jy, jm, jd } }
export const faDate = (s: string) => { const d = jParse(s); return `${WEEKDAYS[weekday(d)]} ${fa(d.jd)} ${MONTHS[d.jm - 1]} ${fa(d.jy)}` }
export const faDay = (iso: string | Date) => { const t = tehran(new Date(iso)); return `${fa(t.jd)} ${MONTHS[t.jm - 1]} ${fa(t.jy)}` }
export const faDateTime = (iso: string | Date) => { const t = tehran(new Date(iso)); return `${fa(t.jd)} ${MONTHS[t.jm - 1]}، ساعت ${fa(t.time)}` }
export const faAgo = (iso: string | null) => {
  if (!iso) return 'هنوز وارد نشده'
  const m = Math.floor((Date.now() - +new Date(iso)) / 60000)
  if (m < 2) return 'همین الان'
  if (m < 60) return `${fa(m)} دقیقه پیش`
  if (m < 1440) return `${fa(Math.floor(m / 60))} ساعت پیش`
  if (m < 10080) return `${fa(Math.floor(m / 1440))} روز پیش`
  return faDay(iso)
}
export const faSize = (b: number) => b < 1024 * 1024 ? `${fa(Math.max(1, Math.round(b / 1024)))} کیلوبایت` : `${fa((b / 1048576).toFixed(1)).replace('.', '٫')} مگابایت`
export const faError = 'ارتباط با سرور برقرار نشد. اینترنت را بررسی کنید و دوباره بزنید.'
