import 'server-only'
import { env } from './env'
import { getSetting, setSetting, codeOf, type Grade, type Task } from './db'
import { answerText, QUESTIONS, type Answers } from './form'
import { fa, faDate } from './fa'

export const GRADES: Record<Grade, string> = { A: 'آماده ارائه', B: 'نیازمند توسعه و بازطراحی', C: 'نیازمند تکمیل اساسی' }

type Result<T> = { ok: true; result: T } | { ok: false; description: string; parameters?: { migrate_to_chat_id?: number } }
export class TelegramError extends Error { constructor(m: string, public migrateTo?: string) { super(m) } }

export async function call<T = unknown>(method: string, body: Record<string, unknown> | FormData): Promise<T> {
  if (!env.botToken) throw new TelegramError('توکن ربات (TELEGRAM_BOT_TOKEN) تنظیم نشده است.')
  let r: Result<T>
  try {
    const form = body instanceof FormData
    const res = await fetch(`${env.telegramBase}/bot${env.botToken}/${method}`, {
      method: 'POST', body: form ? body : JSON.stringify(body), headers: form ? undefined : { 'content-type': 'application/json' }, signal: AbortSignal.timeout(25_000),
    })
    r = await res.json() as Result<T>
  } catch (e) {
    // متن خطای fetch ممکن است نشانی همراه توکن داشته باشد؛ بیرون داده نمی‌شود
    console.error('telegram', method, e instanceof Error ? e.name : 'error')
    throw new TelegramError('سرور به تلگرام وصل نشد.')
  }
  if (!r.ok) throw new TelegramError(explain(r.description), r.parameters?.migrate_to_chat_id?.toString())
  return r.result
}
const explain = (d: string) =>
  /chat not found/i.test(d) ? 'این گروه یا چت پیدا نشد. ربات را عضو گروه کنید و شناسه را دوباره بررسی کنید.'
  : /kicked|not a member|blocked/i.test(d) ? 'ربات دیگر عضو این گروه نیست یا مسدود شده است.'
  : /unauthorized/i.test(d) ? 'توکن ربات درست نیست.' : `تلگرام خطا داد: ${d}`

export const CHAT_KEY = 'tg_chat_id'
export const chatId = () => getSetting(CHAT_KEY)

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
export function caption(t: Task, a: Answers) {
  const type = answerText(QUESTIONS.find(q => q.id === 'q02_content_type')!, a)
  const cut = (s: string, n: number) => s.length > n ? `${s.slice(0, n)}…` : s
  return [
    `<b>${esc(cut(t.title, 120))}</b>`,
    `کد: ${codeOf(t)}${t.version > 1 ? ` (نسخه ${fa(t.version)})` : ''}`,
    type && `نوع محتوا: ${esc(cut(type, 120))}`,
    typeof a.q_deadline === 'string' && `مهلت پروپوزال: ${faDate(a.q_deadline)}`,
    t.owner && `ناشر: ${esc(cut(t.owner.name || t.owner.email, 80))}`,
    '',
    t.grade ? `گرید: <b>${t.grade}</b>، ${GRADES[t.grade]}${t.graded_by ? ` (${esc(cut(t.graded_by, 60))})` : ''}` : 'گرید این پروژه را انتخاب کنید:',
  ].filter(x => typeof x === 'string').join('\n')
}
export const keyboard = (t: Task) => ({
  inline_keyboard: (Object.keys(GRADES) as Grade[]).map(g => [{ text: `${t.grade === g ? '✅ ' : ''}${g}  ${GRADES[g]}`, callback_data: `g:${t.id}:${g}` }]),
})

type Msg = { message_id: number }
export async function sendBrief(t: Task, a: Answers, pdf: Buffer, csv: Buffer, name: string) {
  const send = async (chat: string) => {
    const f = new FormData()
    f.set('chat_id', chat); f.set('caption', caption(t, a)); f.set('parse_mode', 'HTML'); f.set('reply_markup', JSON.stringify(keyboard(t)))
    f.set('document', new Blob([new Uint8Array(pdf)], { type: 'application/pdf' }), `${name}.pdf`)
    const m = await call<Msg>('sendDocument', f)
    const c = new FormData()
    c.set('chat_id', chat); c.set('reply_parameters', JSON.stringify({ message_id: m.message_id, allow_sending_without_reply: true }))
    c.set('document', new Blob([new Uint8Array(csv)], { type: 'text/csv' }), `${name}.csv`)
    await call('sendDocument', c)
    return { chat, message: m.message_id }
  }
  const chat = await chatId()
  if (!chat) throw new TelegramError('گروه تلگرام طراح هنوز در تنظیمات مشخص نشده است.')
  try { return await send(chat) }
  catch (e) {
    // گروه به سوپرگروه تبدیل شده: شناسه‌ی تازه ذخیره و دوباره فرستاده می‌شود
    if (e instanceof TelegramError && e.migrateTo) { await setSetting(CHAT_KEY, e.migrateTo); return send(e.migrateTo) }
    throw e
  }
}
