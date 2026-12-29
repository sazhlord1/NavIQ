'use server'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { profileFor, requireAdmin, requireUser, session, taskFor } from '@/lib/auth'
import * as db from '@/lib/db'
import { deliver } from '@/lib/deliver'
import { env, missingEnv } from '@/lib/env'
import { errorsIn, QUESTIONS, sanitize } from '@/lib/form'
import { toLatin } from '@/lib/fa'
import { call, CHAT_KEY, TelegramError } from '@/lib/telegram'

export type State = { ok?: string; error?: string } | null
const who = (u: db.Profile) => ({ id: u.id, label: u.name || u.email })
const field = (f: FormData, k: string) => String(f.get(k) ?? '').trim()

export async function login(_: State, f: FormData): Promise<State> {
  if (missingEnv().length) return { error: 'سرور هنوز به دیتابیس وصل نشده است.' }
  const email = field(f, 'email').toLowerCase(), password = String(f.get('password') ?? '')
  if (!email || !password) return { error: 'ایمیل و رمز عبور را وارد کنید.' }
  const s = await session()
  const { data, error } = await s.auth.signInWithPassword({ email, password })
  if (error) {
    if (error.code === 'over_request_rate_limit') return { error: 'تعداد تلاش‌ها زیاد شد. چند دقیقه دیگر دوباره امتحان کنید.' }
    return { error: error.status === 400 ? 'ایمیل یا رمز عبور درست نیست.' : 'ورود انجام نشد. چند لحظه دیگر دوباره امتحان کنید.' }
  }
  const p = await profileFor(data.user)
  if (!p) { await s.auth.signOut({ scope: 'local' }); return { error: 'این حساب فعال نیست. با مدیر NavIQ هماهنگ کنید.' } }
  await db.touch(p.id); await db.log(who(p), 'login')
  redirect(p.role === 'admin' ? '/admin' : '/')
}
export async function logout() {
  if (!missingEnv().length) await (await session()).auth.signOut({ scope: 'local' })
  redirect('/login')
}

/* ---------- ناشر ---------- */
export async function newTask() {
  const u = await requireUser()
  const { task, fresh } = await db.createDraft(u.id)
  if (fresh) await db.log(who(u), 'task_created', task.id)
  redirect(`/tasks/${task.id}/edit`)
}

export type SubmitResult = { status: 'sent' } | { status: 'undelivered'; error: string } | { status: 'invalid'; ids: string[] } | { status: 'error'; error: string }
export async function submitTask(id: string): Promise<SubmitResult> {
  const u = await requireUser(), t = await taskFor(u, id, 'write')
  if (!t) return { status: 'error', error: 'این تسک پیدا نشد.' }
  const ids = Object.keys(errorsIn(QUESTIONS, sanitize(t.answers)))
  if (ids.length) return { status: 'invalid', ids }
  const v = await db.recordSubmission(id, t.version)
  if (!v) return { status: 'error', error: 'این فرم همین الان ارسال شده است. صفحه را تازه کنید.' }
  await db.log(who(u), v > 1 ? 'task_resent' : 'task_sent', id, { version: String(v) })
  const r = await deliver(id, who(u))
  revalidatePath('/', 'layout')
  return r.ok ? { status: 'sent' } : { status: 'undelivered', error: r.error }
}
export async function retryDelivery(id: string): Promise<State> {
  const u = await requireUser(), t = await taskFor(u, id, 'read')
  if (!t || !t.version) return { error: 'این تسک پیدا نشد.' }
  if (t.delivery === 'ok') return { ok: 'این نسخه قبلاً رسیده است.' }
  const r = await deliver(id, who(u))
  revalidatePath(`/tasks/${id}`)
  return r.ok ? { ok: 'برای طراح ارسال شد.' } : { error: r.error }
}
const OUTCOMES: db.Outcome[] = ['open', 'success', 'fail']
export async function setOutcome(id: string, outcome: db.Outcome): Promise<State> {
  const u = await requireUser(), t = await taskFor(u, id, 'write')
  if (!t || !t.version || !OUTCOMES.includes(outcome)) return { error: 'وضعیت ثبت نشد.' }
  if (t.outcome !== outcome) { await db.patchTask(id, { outcome }); await db.log(who(u), 'outcome', id, { outcome }) }
  revalidatePath('/tasks'); revalidatePath(`/tasks/${id}`)
  return { ok: 'ثبت شد.' }
}
export async function removeDraft(id: string) {
  const u = await requireUser(), t = await taskFor(u, id, 'write')
  if (t && !t.version) { await db.deleteDraft(t); await db.log(who(u), 'draft_deleted', null, { title: t.title }) }
  revalidatePath('/tasks'); redirect('/tasks')
}

/* ---------- ادمین ---------- */
const weak = (p: string) => p.length < 8 ? 'رمز عبور باید دست‌کم ۸ کاراکتر باشد.' : null

export async function createUser(_: State, f: FormData): Promise<State> {
  const a = await requireAdmin()
  const name = field(f, 'name').slice(0, 120), email = field(f, 'email').toLowerCase(), password = String(f.get('password') ?? '')
  if (!name) return { error: 'نام ناشر را وارد کنید.' }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return { error: 'ایمیل درست نیست.' }
  const w = weak(password); if (w) return { error: w }
  try {
    const p = await db.createPublisher(email, password, name)
    if (p === 'exists') return { error: 'برای این ایمیل قبلاً حساب ساخته شده است.' }
    await db.log(who(a), 'user_created', null, { user: name })
  } catch (e) { console.error(e); return { error: 'حساب ساخته نشد. دوباره امتحان کنید.' } }
  revalidatePath('/admin')
  return { ok: `حساب ${name} ساخته شد.` }
}
export async function resetPassword(id: string, _: State, f: FormData): Promise<State> {
  const a = await requireAdmin(), p = await db.getProfile(id), password = String(f.get('password') ?? '')
  if (!p || p.role === 'admin') return { error: 'این حساب پیدا نشد.' }
  const w = weak(password); if (w) return { error: w }
  try { await db.setPassword(id, password) } catch (e) { console.error(e); return { error: 'رمز عوض نشد. دوباره امتحان کنید.' } }
  await db.log(who(a), 'password_reset', null, { user: p.name })
  return { ok: 'رمز جدید ثبت شد.' }
}
export async function toggleUser(id: string) {
  const a = await requireAdmin(), p = await db.getProfile(id)
  if (!p || p.role === 'admin') return
  await db.setActive(id, !p.active)
  await db.log(who(a), p.active ? 'user_disabled' : 'user_enabled', null, { user: p.name })
  revalidatePath('/admin', 'layout')
}
const tg = async (fn: () => Promise<string>): Promise<State> => {
  try { return { ok: await fn() } } catch (e) { if (!(e instanceof TelegramError)) console.error(e); return { error: e instanceof TelegramError ? e.message : 'انجام نشد. دوباره امتحان کنید.' } }
}
export async function saveChat(_: State, f: FormData): Promise<State> {
  const a = await requireAdmin()
  const id = toLatin(field(f, 'chat')).replace(/\s/g, '')
  if (!/^-?\d{4,20}$/.test(id)) return { error: 'شناسه فقط عدد است و برای گروه‌ها با منفی شروع می‌شود؛ مثل ‎-1001234567890' }
  return tg(async () => {
    await call('sendMessage', { chat_id: id, text: 'NavIQ به این گفتگو وصل شد. بریف‌های تازه اینجا فرستاده می‌شوند.' })
    await db.setSetting(CHAT_KEY, id); await db.log(who(a), 'settings', null, { what: 'مقصد تلگرام' })
    revalidatePath('/admin/settings')
    return 'ذخیره شد و یک پیام آزمایشی فرستادیم.'
  })
}
export async function connectBot(_: State): Promise<State> {
  const a = await requireAdmin()
  if (!/^[\w-]{16,256}$/.test(env.webhookSecret)) return { error: 'TELEGRAM_WEBHOOK_SECRET را با دست‌کم ۱۶ حرف انگلیسی یا عدد تنظیم کنید.' }
  return tg(async () => {
    await call('setWebhook', { url: `${env.appUrl}/api/telegram`, secret_token: env.webhookSecret, allowed_updates: ['message', 'callback_query'] })
    await db.log(who(a), 'settings', null, { what: 'اتصال ربات' }); revalidatePath('/admin/settings')
    return 'ربات وصل شد.'
  })
}
