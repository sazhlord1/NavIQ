import 'server-only'
import { listFiles, listSubmissions, log, patchTask, type Task } from './db'
import { completeness } from './complete'
import { sanitize } from './form'

/** درصد تکمیل آخرین نسخه‌ی ارسال‌شده را حساب و ذخیره می‌کند. */
export async function measure(id: string, quiet = false) {
  const [files, subs] = await Promise.all([listFiles(id), listSubmissions(id)])
  const c = completeness(sanitize(subs[0].answers), files)
  await patchTask(id, { score: c.percent, score_detail: c })
  if (!quiet) await log({ id: null, label: 'NavIQ' }, 'measured', id, { percent: String(c.percent) })
  return c
}
/** تسک‌هایی که پیش از این روش فرستاده شده‌اند؛ امتیاز قدیمی با درصد جایگزین می‌شود. */
export async function measureOld(tasks: Task[]) {
  for (const t of tasks) if (t.version > 0 && t.score_detail?.v !== 2) { const c = await measure(t.id, true); Object.assign(t, { score: c.percent, score_detail: c }) }
  return tasks
}
