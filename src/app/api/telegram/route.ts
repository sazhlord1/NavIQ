import { createHash, timingSafeEqual } from 'node:crypto'
import { canManage } from '@/lib/auth'
import { getTask, linkTelegram, log, profileByTelegram, type Grade } from '@/lib/db'
import { webhookSecret } from '@/lib/env'
import { setGrade } from '@/lib/grade'
import { call, GRADES } from '@/lib/telegram'

export const maxDuration = 60
type User = { id: number; first_name?: string; last_name?: string; username?: string }
type Update = {
  message?: { text?: string; from?: User; chat: { id: number; type?: string } }
  callback_query?: { id: string; data?: string; from: User }
}
const hash = (s: string) => createHash('sha256').update(s).digest()

/** وبهوک ربات: /start تلگرام ادمین را وصل می‌کند یا شناسه‌ی گروه را می‌دهد؛ دکمه‌ها گرید را عوض می‌کنند. */
export async function POST(req: Request) {
  const given = req.headers.get('x-telegram-bot-api-secret-token') ?? ''
  if (!webhookSecret || !timingSafeEqual(hash(given), hash(webhookSecret))) return new Response(null, { status: 401 })
  const u = await req.json().catch(() => ({})) as Update
  // خطا هم ۲۰۰ می‌گیرد؛ وگرنه تلگرام همان پیام را بارها می‌فرستد
  try {
    if (u.message) await message(u.message)
    if (u.callback_query) await grade(u.callback_query)
  } catch (e) { console.error('webhook', e) }
  return Response.json({ ok: true })
}

async function message(m: NonNullable<Update['message']>) {
  const [, token] = /^\/(?:start|id)(?:@\w+)?(?:\s+([\w-]{24}))?\s*$/.exec(m.text ?? '') ?? [null, null]
  if (token === null) return
  const say = (text: string) => call('sendMessage', { chat_id: m.chat.id, parse_mode: 'HTML', text })
  if (token && m.from && (m.chat.type ?? 'private') === 'private') {
    const name = [m.from.first_name, m.from.last_name].filter(Boolean).join(' ') || m.from.username || ''
    const p = await linkTelegram(token, String(m.from.id), name)
    if (!p) return say('این لینک دیگر معتبر نیست. از پنل NavIQ یک لینک تازه بگیرید.')
    await log({ id: p.id, label: p.name || p.email }, 'telegram_linked')
    return say('تلگرام شما به NavIQ وصل شد. تسک‌هایتان از این به بعد همین‌جا می‌رسد.')
  }
  await say(`شناسه این گفتگو:\n<code>${m.chat.id}</code>\n\nاگر این گروه طراحی است، آن را در NavIQ، بخش تلگرام وارد کنید.`)
}

async function grade(q: NonNullable<Update['callback_query']>) {
  const answer = (text: string, alert = false) => call('answerCallbackQuery', { callback_query_id: q.id, text, show_alert: alert })
  const [, id, g] = /^g:([0-9a-f-]{36}):([ABC])$/.exec(q.data ?? '') ?? []
  const t = id ? await getTask(id) : null
  if (!t || !t.version) return answer('این تسک پیدا نشد.', true)
  const p = await profileByTelegram(String(q.from.id))
  if (!p?.active || !canManage(p, t)) return answer('فقط ادمینی که این تسک به او ارجاع شده می‌تواند گرید را عوض کند. اول تلگرامتان را از پنل NavIQ وصل کنید.', true)
  if (t.grade === g && t.graded_by) return answer(`گرید ${g} از قبل ثبت شده است.`)
  await answer(`گرید ${g} ثبت شد: ${GRADES[g as Grade]}`)
  await setGrade(t, g as Grade, { id: p.id, label: p.name || p.email })
}
