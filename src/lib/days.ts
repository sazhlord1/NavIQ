import * as jalaali from 'jalaali-js'
import type { JDate } from './fa'
/** فاصله‌ی یک تاریخ شمسی تا روز داده‌شده، به روز */
export default function daysUntil(d: JDate, from: Date) {
  const g = jalaali.toGregorian(d.jy, d.jm, d.jd)
  return Math.round((Date.UTC(g.gy, g.gm - 1, g.gd) - Date.UTC(from.getUTCFullYear(), from.getUTCMonth(), from.getUTCDate())) / 86_400_000)
}
