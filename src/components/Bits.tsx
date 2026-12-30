import Link from 'next/link'
import type { Activity, Task } from '@/lib/db'
import { PRIORITY, type Priority } from '@/lib/form'
import { STATUS, type Status } from '@/lib/status'
import { fa, faAgo, faDateTime } from '@/lib/fa'

export function PriorityBadge({ value, big }: { value: Priority | null; big?: boolean }) {
  return value && <span className={`grade grade-${value} ${big ? 'grade-big' : ''}`} title={`اهمیت پروژه: ${PRIORITY[value]}`}><span>اهمیت</span><b dir="ltr">{value}</b>{big && <span>{PRIORITY[value]}</span>}</span>
}
export const Percent = ({ value }: { value: number }) => <span className="pct" title="تکمیل اطلاعات"><progress max={100} value={value} aria-hidden="true" />٪{fa(value)} تکمیل</span>
export const OUTCOME = { open: 'بدون نتیجه', success: 'موفق', fail: 'ناموفق' }
/** ناشر فقط می‌بیند کار کجاست؛ مشکل تلگرام به او مربوط نیست. */
export const statusOf = (t: Task) => !t.version ? 'پیش‌نویس' : t.assignees?.length ? 'پیش طراح' : 'در صف بررسی'

function say(a: Activity) {
  const d = a.detail
  switch (a.action) {
    case 'login': return 'وارد شد'
    case 'task_created': return 'تسک تازه ساخت'
    case 'task_sent': return 'درخواست را فرستاد'
    case 'task_resent': return `نسخه ${fa(d.version ?? '')} را فرستاد`
    case 'delivery_failed': return `ارسال به تلگرام انجام نشد: ${d.error ?? ''}`
    case 'outcome': return `نتیجه را «${OUTCOME[d.outcome as keyof typeof OUTCOME] ?? ''}» گذاشت`
    case 'status': return `کارت را از ${STATUS[d.from as Status] ?? ''} به ${STATUS[d.to as Status] ?? ''} برد`
    case 'measured': return `تکمیل اطلاعات را ٪${fa(d.percent ?? '')} حساب کرد`
    case 'rank_on': return `اجازه تعیین اهمیت پروژه را به ${d.user} داد`
    case 'rank_off': return `اجازه تعیین اهمیت پروژه را از ${d.user} گرفت`
    case 'grade': return d.from ? `گرید را از ${d.from} به ${d.grade} تغییر داد` : `گرید ${d.grade} داد`
    case 'auto_grade': return `گرید خودکار ${d.grade} داد`
    case 'assigned': return `تسک را به ${d.to} ارجاع داد`
    case 'unassigned': return `ارجاع به ${d.to} را برداشت`
    case 'signup': return 'ثبت‌نام کرد'
    case 'admin_added': return `${d.user} را ادمین کرد`
    case 'admin_removed': return `${d.user} را از ادمین‌ها برداشت`
    case 'telegram_linked': return 'تلگرامش را وصل کرد'
    case 'draft_deleted': return `پیش‌نویس «${d.title || 'بدون نام'}» را حذف کرد`
    case 'task_deleted': return `کارت «${d.title || 'بدون نام'}» (${d.code}) را حذف کرد`
    case 'user_created': return `حساب ${d.user} را ساخت`
    case 'user_enabled': return `حساب ${d.user} را فعال کرد`
    case 'user_disabled': return `حساب ${d.user} را غیرفعال کرد`
    case 'password_reset': return `رمز ${d.user} را عوض کرد`
    case 'settings': return `${d.what} را تنظیم کرد`
  }
}
export function Timeline({ items, link = true }: { items: Activity[]; link?: boolean }) {
  if (!items.length) return <p className="muted">هنوز کاری ثبت نشده است.</p>
  return (
    <ol className="timeline">
      {items.map(a => <li key={a.id} data-a={a.action}><div><strong>{a.actor_label}</strong> {say(a)}{link && a.task && a.task_id && <> در <Link className="link" href={`/tasks/${a.task_id}`}>{a.task.title || `NQ-${a.task.num}`}</Link></>}</div><time dateTime={a.created_at} title={faDateTime(a.created_at)}>{faAgo(a.created_at)}</time></li>)}
    </ol>
  )
}
