import 'server-only'
import { env } from './env'
import { codeOf, getSetting, listSent, listSubmissions, setSetting, type Grade, type Sent, type Task } from './db'
import { answerText, QUESTIONS, sanitize, type Answers } from './form'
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
  : /kicked|not a member|blocked|initiate/i.test(d) ? 'ربات عضو این گروه نیست، یا گیرنده آن را مسدود کرده است.'
  : /unauthorized/i.test(d) ? 'توکن ربات درست نیست.' : `تلگرام خطا داد: ${d}`

export const CHAT_KEY = 'tg_chat_id'
/** فقط گروه (شناسه‌ی منفی). چت خصوصی اینجا حساب نمی‌شود، چون تسک فقط باید به کسی برسد که به او ارجاع شده. */
export const chatId = async () => { const id = await getSetting(CHAT_KEY); return id?.startsWith('-') ? id : '' }
export const botName = async () => (await call<{ username: string }>('getMe', {})).username

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
const cut = (s: string, n: number) => s.length > n ? `${s.slice(0, n)}…` : s

export function caption(t: Task, a: Answers) {
  const type = answerText(QUESTIONS.find(q => q.id === 'q02_content_type')!, a)
  const team = (t.assignees ?? []).map(x => x.admin?.name || x.admin?.email).filter(Boolean).join('، ')
  return [
    `<b>${esc(cut(t.title, 120))}</b>`,
    `کد: ${codeOf(t)}${t.version > 1 ? ` (نسخه ${fa(t.version)})` : ''}`,
    type && `نوع محتوا: ${esc(cut(type, 120))}`,
    typeof a.q_deadline === 'string' && `مهلت پروپوزال: ${faDate(a.q_deadline)}`,
    t.owner && `ناشر: ${esc(cut(t.owner.name || t.owner.email, 80))}`,
    team ? `ارجاع به: ${esc(cut(team, 150))}` : 'هنوز به کسی ارجاع نشده است.',
    '',
    t.grade ? `گرید: <b>${t.grade}</b>، ${GRADES[t.grade]}${t.graded_by ? ` (${esc(cut(t.graded_by, 60))})` : ' (خودکار)'}` : 'گرید هنوز مشخص نیست.',
  ].filter(x => typeof x === 'string').join('\n')
}
export const keyboard = (t: Task) => ({
  inline_keyboard: [
    ...(Object.keys(GRADES) as Grade[]).map(g => [{ text: `${t.grade === g ? '✅ ' : ''}${g}  ${GRADES[g]}`, callback_data: `g:${t.id}:${g}` }]),
    ...(env.appUrl.startsWith('https:') ? [[{ text: 'باز کردن در NavIQ', url: `${env.appUrl}/tasks/${t.id}` }]] : []),
  ],
})

/** PDF و CSV را به یک چت می‌فرستد و شناسه‌ی واقعی چت و پیام را برمی‌گرداند. */
export async function sendBrief(chat: string, t: Task, a: Answers, pdf: Buffer, csv: Buffer, name: string): Promise<{ chat: string; message: number }> {
  const f = new FormData()
  f.set('chat_id', chat); f.set('caption', caption(t, a)); f.set('parse_mode', 'HTML'); f.set('reply_markup', JSON.stringify(keyboard(t)))
  f.set('document', new Blob([new Uint8Array(pdf)], { type: 'application/pdf' }), `${name}.pdf`)
  let m: { message_id: number }
  try { m = await call('sendDocument', f) }
  catch (e) {
    // گروه به سوپرگروه تبدیل شده: شناسه‌ی تازه ذخیره و دوباره فرستاده می‌شود
    if (e instanceof TelegramError && e.migrateTo && chat === await chatId()) { await setSetting(CHAT_KEY, e.migrateTo); return sendBrief(e.migrateTo, t, a, pdf, csv, name) }
    throw e
  }
  const c = new FormData()
  c.set('chat_id', chat); c.set('reply_parameters', JSON.stringify({ message_id: m.message_id, allow_sending_without_reply: true }))
  c.set('document', new Blob([new Uint8Array(csv)], { type: 'text/csv' }), `${name}.csv`)
  await call('sendDocument', c)
  return { chat, message: m.message_id }
}

/** گرید و نام ارجاع‌شده‌ها را زیر همه‌ی پیام‌های همین نسخه به‌روز می‌کند؛ خطا مزاحم کار اصلی نمی‌شود. */
export async function refreshMessages(t: Task) {
  if (!t.version) return
  const [sent, subs] = await Promise.all([listSent(t.id, t.version), listSubmissions(t.id)])
  const text = caption(t, sanitize(subs[0].answers)), reply_markup = keyboard(t)
  await Promise.all(sent.map(s => call('editMessageCaption', { chat_id: s.chat_id, message_id: s.message_id, caption: text, parse_mode: 'HTML', reply_markup })
    .catch(e => console.error('refresh', e instanceof Error ? e.message : e))))
}
/** بعد از حذف کارت: دکمه‌ها برداشته می‌شوند تا کسی روی تسکی که دیگر نیست کار نکند. */
export async function markDeleted(t: Task, sent: Sent[]) {
  const text = `<b>${esc(cut(t.title, 120))}</b>\nکد: ${codeOf(t)}\n\nاین تسک از NavIQ حذف شده است.`
  await Promise.all(sent.map(s => call('editMessageCaption', { chat_id: s.chat_id, message_id: s.message_id, caption: text, parse_mode: 'HTML' })
    .catch(e => console.error('mark deleted', e instanceof Error ? e.message : e))))
}
