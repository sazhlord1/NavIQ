import 'server-only'
import { codeOf, getTask, listFiles, listSent, listSubmissions, log, mainAdmin, patchTask, recordSent, type Task } from './db'
import { env } from './env'
import { fileName, toCsv, type Brief } from './export'
import { sanitize, type Answers } from './form'
import { chatId, GRADES, sendBrief, TelegramError } from './telegram'
import { toPdf } from './pdf'

export async function briefOf(t: Task, answers: Answers): Promise<Brief> {
  const files = await listFiles(t.id)
  return {
    code: codeOf(t), projectId: t.id, title: typeof answers.q01_name === 'string' ? answers.q01_name.trim() : t.title, version: t.version,
    owner: t.owner?.name || t.owner?.email || '', createdAt: t.created_at, sentAt: t.sent_at, answers,
    files: files.map(f => ({ category: f.category, name: f.name, size: f.size, url: `${env.appUrl}/d/${f.download_token}` })),
    grade: t.grade ? { value: t.grade, label: GRADES[t.grade], by: t.graded_by } : null,
  }
}

/**
 * آخرین نسخه را به هر کسی که باید داشته باشد می‌رساند و به هیچ چتی دو بار نمی‌فرستد:
 * ادمین اصلی همیشه؛ ادمین‌های ارجاع‌شده و گروه طراح فقط بعد از ارجاع.
 */
export async function deliver(taskId: string, actor: { id: string | null; label: string }): Promise<{ ok: true } | { ok: false; error: string }> {
  const t = (await getTask(taskId))!, team = t.assignees ?? []
  const main = await mainAdmin()
  const targets = new Set<string>(), required = new Set<string>()
  if (main?.telegram_id) targets.add(main.telegram_id)
  const problems: string[] = []
  if (team.length) {
    const group = await chatId()
    if (group) { targets.add(group); required.add(group) }
    for (const x of team) {
      const id = x.admin?.telegram_id
      if (id) { targets.add(id); required.add(id) } else problems.push(`${x.admin?.name || x.admin?.email} هنوز تلگرامش را وصل نکرده است.`)
    }
  }
  const done = new Set((await listSent(t.id, t.version)).map(s => s.chat_id))
  const todo = [...targets].filter(c => !done.has(c))
  let error = ''
  if (todo.length) try {
    const answers = sanitize((await listSubmissions(t.id))[0].answers), brief = await briefOf(t, answers)
    const pdf = await toPdf(brief), csv = toCsv(brief), name = fileName(brief.code, brief.title)
    for (const c of todo) try {
      const s = await sendBrief(c, { ...t, title: brief.title }, answers, pdf, csv, name)
      await recordSent(t.id, t.version, { chat_id: s.chat, message_id: s.message }); done.add(c)
    } catch (e) {
      if (!(e instanceof TelegramError)) console.error('deliver', e)
      if (required.has(c)) error ||= e instanceof TelegramError ? e.message : 'ساخت یا ارسال فایل‌ها انجام نشد.'
      else console.error('deliver main', e instanceof Error ? e.message : e)
    }
  } catch (e) { console.error('deliver', e); if (required.size) error = 'ساخت فایل‌ها انجام نشد.' }
  if (!team.length) return { ok: true }
  if (!error && ![...required].some(c => done.has(c))) error = problems.join(' ')
  await patchTask(t.id, error ? { delivery: 'failed', delivery_error: error } : { delivery: 'ok', delivery_error: null })
  if (error) { await log(actor, 'delivery_failed', t.id, { error }); return { ok: false, error } }
  return { ok: true }
}
