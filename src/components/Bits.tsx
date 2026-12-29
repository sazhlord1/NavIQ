import Link from 'next/link'
import type { Activity, Grade, Task } from '@/lib/db'
import { fa, faAgo, faDateTime } from '@/lib/fa'

const MEAN: Record<Grade, string> = { A: 'آماده ارائه', B: 'نیازمند توسعه و بازطراحی', C: 'نیازمند تکمیل اساسی' }
export function GradeBadge({ grade, big }: { grade: Grade | null; big?: boolean }) {
  return grade ? <span className={`grade grade-${grade} ${big ? 'grade-big' : ''}`}><b dir="ltr">{grade}</b><span>{MEAN[grade]}</span></span> : <span className="grade grade-none">{big ? 'گرید هنوز مشخص نشده' : 'بدون گرید'}</span>
}
export const OUTCOME = { open: 'در جریان', success: 'موفق', fail: 'ناموفق' }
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
