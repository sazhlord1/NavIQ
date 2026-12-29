import { createHash, timingSafeEqual } from 'node:crypto'
import { getTask, listSubmissions, log, patchTask, type Grade } from '@/lib/db'
import { webhookSecret } from '@/lib/env'
import { sanitize } from '@/lib/form'
import { call, caption, chatId, GRADES, keyboard } from '@/lib/telegram'

type User = { first_name?: string; last_name?: string; username?: string }
type Update = {
  message?: { text?: string; chat: { id: number } }
  callback_query?: { id: string; data?: string; from: User; message?: { message_id: number; chat: { id: number } } }
}
const hash = (s: string) => createHash('sha256').update(s).digest()

/** وبهوک ربات: /start شناسه‌ی چت را می‌دهد، دکمه‌ها گرید را ثبت می‌کنند. */
export async function POST(req: Request) {
  const given = req.headers.get('x-telegram-bot-api-secret-token') ?? ''
  if (!webhookSecret || !timingSafeEqual(hash(given), hash(webhookSecret))) return new Response(null, { status: 401 })
  const u = await req.json().catch(() => ({})) as Update
  // خطا هم ۲۰۰ می‌گیرد؛ وگرنه تلگرام همان پیام را بارها می‌فرستد
  try {
    if (u.message && /^\/(start|id)\b/.test(u.message.text ?? ''))
      await call('sendMessage', { chat_id: u.message.chat.id, parse_mode: 'HTML', text: `شناسه این گفتگو:\n<code>${u.message.chat.id}</code>\n\nآن را در NavIQ، بخش ادمین، تنظیمات وارد کنید.` })
    if (u.callback_query) await grade(u.callback_query)
  } catch (e) { console.error('webhook', e) }
  return Response.json({ ok: true })
}

async function grade(q: NonNullable<Update['callback_query']>) {
  const answer = (text: string, alert = false) => call('answerCallbackQuery', { callback_query_id: q.id, text, show_alert: alert })
  const [, id, g] = /^g:([0-9a-f-]{36}):([ABC])$/.exec(q.data ?? '') ?? []
  const chat = q.message ? String(q.message.chat.id) : ''
  const t = id ? await getTask(id) : null
  if (!t || !t.version) return answer('این تسک پیدا نشد.', true)
  if (chat !== t.tg_chat_id && chat !== await chatId()) return answer('گرید فقط در گروه طراح ثبت می‌شود.', true)
  const by = [q.from.first_name, q.from.last_name].filter(Boolean).join(' ') || q.from.username || 'طراح'
  if (t.grade === g) return answer(`گرید ${g} از قبل ثبت شده است.`)
  const patch = { grade: g as Grade, graded_by: by.slice(0, 120), graded_at: new Date().toISOString() }
  await patchTask(t.id, patch)
  await log({ id: null, label: patch.graded_by }, 'grade', t.id, { grade: g, ...(t.grade ? { from: t.grade } : {}) })
  await answer(`گرید ${g} ثبت شد: ${GRADES[g as Grade]}`)
  const next = { ...t, ...patch }
  const latest = sanitize((await listSubmissions(t.id))[0].answers)
  await call('editMessageCaption', { chat_id: chat, message_id: q.message!.message_id, caption: caption(next, latest), parse_mode: 'HTML', reply_markup: keyboard(next) })
}
