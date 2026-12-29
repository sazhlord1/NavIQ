import 'server-only'
import { codeOf, getTask, listFiles, listSubmissions, log, patchTask, type Task } from './db'
import { env } from './env'
import { fileName, toCsv, type Brief } from './export'
import { sanitize, type Answers } from './form'
import { GRADES, sendBrief, TelegramError } from './telegram'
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

/** آخرین نسخه‌ی ثبت‌شده را به تلگرام می‌فرستد. اگر نشد، نسخه محفوظ است و دوباره فرستادنی. */
export async function deliver(taskId: string, actor: { id: string | null; label: string }): Promise<{ ok: true } | { ok: false; error: string }> {
  const t = (await getTask(taskId))!
  try {
    const answers = sanitize((await listSubmissions(t.id))[0].answers)
    const brief = await briefOf(t, answers)
    const sent = await sendBrief({ ...t, title: brief.title }, answers, await toPdf(brief), toCsv(brief), fileName(brief.code, brief.title))
    await patchTask(t.id, { delivery: 'ok', delivery_error: null, tg_chat_id: sent.chat, tg_message_id: sent.message })
    return { ok: true }
  } catch (e) {
    if (!(e instanceof TelegramError)) console.error('deliver', e)
    const error = e instanceof TelegramError ? e.message : 'ساخت یا ارسال فایل‌ها انجام نشد.'
    await patchTask(t.id, { delivery: 'failed', delivery_error: error })
    await log(actor, 'delivery_failed', t.id, { error })
    return { ok: false, error }
  }
}
