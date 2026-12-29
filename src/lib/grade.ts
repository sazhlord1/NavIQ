import 'server-only'
import { getTask, listFiles, listSubmissions, log, patchTask, type Task } from './db'
import { autoGrade, type Grade } from './grading'
import { sanitize } from './form'
import { refreshMessages } from './telegram'

/** گرید خودکار آخرین نسخه. اگر ادمین قبلاً گرید را دستی گذاشته باشد، همان می‌ماند و فقط برآورد تازه ذخیره می‌شود. */
export async function gradeTask(id: string) {
  const t = (await getTask(id))!
  const [files, subs] = await Promise.all([listFiles(id), listSubmissions(id)])
  const s = autoGrade(sanitize(subs[0].answers), files, new Date(t.sent_at ?? Date.now()))
  const manual = !!t.graded_by
  await patchTask(id, { score: s.total, score_detail: s, auto_grade: s.grade, ...(manual ? {} : { grade: s.grade, graded_at: new Date().toISOString() }) })
  await log({ id: null, label: 'NavIQ' }, 'auto_grade', id, { grade: s.grade })
  return s
}
/** تسک‌هایی که پیش از گرید خودکار فرستاده شده‌اند */
export async function gradeOld(tasks: Task[]) {
  const old = tasks.filter(t => t.version > 0 && t.score == null)
  for (const t of old) { const s = await gradeTask(t.id); Object.assign(t, { score: s.total, score_detail: s, auto_grade: s.grade, grade: t.graded_by ? t.grade : s.grade }) }
  return tasks
}
export async function setGrade(t: Task, grade: Grade, actor: { id: string | null; label: string }) {
  if (t.grade === grade && t.graded_by) return
  await patchTask(t.id, { grade, graded_by: actor.label.slice(0, 120), graded_at: new Date().toISOString() })
  await log(actor, 'grade', t.id, { grade, ...(t.grade && t.grade !== grade ? { from: t.grade } : {}) })
  await refreshMessages((await getTask(t.id))!)
}
