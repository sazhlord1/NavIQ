'use server'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { createHash } from 'node:crypto'
import { headers } from 'next/headers'
import { answersOf, canManage, isMain, profileFor, requireAdmin, requireMain, requireUser, session, taskFor } from '@/lib/auth'
import * as db from '@/lib/db'
import { deliver } from '@/lib/deliver'
import { env, missingEnv, webhookSecret } from '@/lib/env'
import { errorsIn, QUESTIONS } from '@/lib/form'
import { toLatin } from '@/lib/fa'
import { measure } from '@/lib/measure'
import { STATUS, type Status } from '@/lib/status'
import { botName, markDeleted, call, CHAT_KEY, refreshMessages, TelegramError } from '@/lib/telegram'

export type State = { ok?: string; error?: string } | null
const who = (u: db.Profile) => ({ id: u.id, label: u.name || u.email })
const field = (f: FormData, k: string) => String(f.get(k) ?? '').trim()
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/
const weak = (p: string) => p.length < 8 ? 'رمز عبور باید دست‌کم ۸ کاراکتر باشد.' : null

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
export async function signup(_: State, f: FormData): Promise<State> {
  if (missingEnv().length) return { error: 'سرور هنوز به دیتابیس وصل نشده است.' }
  const name = field(f, 'name').slice(0, 120), email = field(f, 'email').toLowerCase(), password = String(f.get('password') ?? '')
  if (!name) return { error: 'یک نام برای خودتان بنویسید.' }
  if (!EMAIL.test(email)) return { error: 'ایمیل درست نیست.' }
  const w = weak(password); if (w) return { error: w }
  const addr = ((await headers()).get('x-forwarded-for') ?? '').split(',')[0].trim()
  const ip = createHash('sha256').update(`${env.service}:${addr}`).digest('hex').slice(0, 16)
  try {
    if (await db.recentSignups(ip) >= 5) return { error: 'از این اتصال چند حساب ساخته شده است. یک ساعت دیگر دوباره امتحان کنید.' }
    const p = await db.createUserAccount(email, password, name)
    if (p === 'exists') return { error: 'با این ایمیل قبلاً حساب ساخته شده است. از صفحه ورود وارد شوید.' }
    await db.log(who(p), 'signup', null, { ip })
    const { error } = await (await session()).auth.signInWithPassword({ email, password })
    if (error) return { ok: 'حساب ساخته شد. حالا از صفحه ورود وارد شوید.' }
    await db.touch(p.id)
  } catch (e) { console.error(e); return { error: 'حساب ساخته نشد. چند لحظه دیگر دوباره امتحان کنید.' } }
  redirect('/')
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

export type SubmitResult = { status: 'sent' } | { status: 'invalid'; ids: string[] } | { status: 'error'; error: string }
/** ثبت نسخه، درصد تکمیل و خبر به ادمین اصلی. ارسال برای طراح بعد از ارجاع انجام می‌شود. */
export async function submitTask(id: string): Promise<SubmitResult> {
  const u = await requireUser(), t = await taskFor(u, id, 'open')
  if (!t) return { status: 'error', error: 'این تسک پیدا نشد.' }
  const a = answersOf(t), ids = Object.keys(errorsIn(QUESTIONS, a))
  if (ids.length) return { status: 'invalid', ids }
  // اگر اجازه‌ی تعیین اهمیت از آخرین ذخیره تا حالا عوض شده باشد، نسخه با اجازه‌ی فعلی ثبت می‌شود
  if (a.can_rank !== t.answers.can_rank) await db.patchTask(id, { answers: a })
  const v = await db.recordSubmission(id, t.version)
  if (!v) return { status: 'error', error: 'این فرم همین الان ارسال شده است. صفحه را تازه کنید.' }
  await db.log(who(u), v > 1 ? 'task_resent' : 'task_sent', id, { version: String(v) })
  // نسخه ثبت شده است؛ از اینجا به بعد هیچ خطایی نباید به ناشر بگوید فرم نرسیده
  try {
    await measure(id)
    const main = await db.mainAdmin(), team = (t.assignees ?? []).map(x => x.admin_id)
    await db.notify([...(main ? [main.id] : []), ...team].filter(x => x !== u.id), v > 1 ? 'resent' : 'new_task', id)
    await deliver(id, who(u))
  } catch (e) { console.error('after submit', e) }
  revalidatePath('/', 'layout')
  return { status: 'sent' }
}
export async function retryDelivery(id: string): Promise<State> {
  const u = await requireAdmin(), t = await db.getTask(id)
  if (!t || !t.version || !canManage(u, t)) return { error: 'این تسک پیدا نشد.' }
  const r = await deliver(id, who(u))
  revalidatePath(`/tasks/${id}`)
  return r.ok ? { ok: 'به تلگرام رسید.' } : { error: r.error }
}
const OUTCOMES: db.Outcome[] = ['open', 'success', 'fail']
export async function setOutcome(id: string, outcome: db.Outcome): Promise<State> {
  const u = await requireUser(), t = await taskFor(u, id, 'own')
  if (!t || !t.version || t.status !== 'done' || !OUTCOMES.includes(outcome)) return { error: 'وضعیت ثبت نشد.' }
  if (t.outcome !== outcome) { await db.patchTask(id, { outcome }); await db.log(who(u), 'outcome', id, { outcome }) }
  revalidatePath('/tasks'); revalidatePath(`/tasks/${id}`)
  return { ok: 'ثبت شد.' }
}
export async function removeDraft(id: string) {
  const u = await requireUser(), t = await taskFor(u, id, 'own')
  if (t && !t.version) { await db.deleteTask(t); await db.log(who(u), 'draft_deleted', null, { title: t.title }) }
  revalidatePath('/tasks'); redirect('/tasks')
}
/** «منصرف شدن» داخل فرم: پیش‌نویس حذف می‌شود؛ کارتِ ارسال‌شده به آخرین نسخه‌ی ارسالی برمی‌گردد. */
export async function cancelForm(id: string, seen: string[]): Promise<State> {
  const u = await requireUser(), t = await taskFor(u, id, 'open')
  // اگر کس دیگری بعد از باز شدن این فرم چیزی نوشته، تغییر او دست نمی‌خورد
  if (t?.version) { if (seen.includes(t.rev ?? '')) await db.discardChanges(t) }
  else if (t) {
    if (t.owner_id !== u.id) return { error: 'پیش‌نویس را فقط صاحبش از اینجا حذف می‌کند.' }
    await db.deleteTask(t); await db.log(who(u), 'draft_deleted', null, { title: t.title })
  }
  revalidatePath('/', 'layout')
  return { ok: 'انجام شد.' }
}

/* ---------- ادمین‌ها ---------- */
/** جابه‌جایی کارت بین ستون‌ها؛ ادمین اصلی همه‌ی کارت‌ها، ادمین دیگر فقط کارت‌های خودش. */
export async function moveCard(id: string, status: Status): Promise<State> {
  const u = await requireAdmin(), t = await db.getTask(id)
  if (!t || !t.version || !canManage(u, t) || !Object.hasOwn(STATUS, status)) return { error: 'این کارت جابه‌جا نشد. صفحه را تازه کنید.' }
  if (t.status !== status) { await db.patchTask(id, { status }); await db.log(who(u), 'status', id, { from: t.status, to: status }) }
  revalidatePath('/admin/tasks'); revalidatePath('/tasks'); revalidatePath(`/tasks/${id}`)
  return { ok: 'ثبت شد.' }
}
/** اجازه‌ی تعیین درجه‌ی اهمیت در انتهای فرم */
export async function setCanRank(id: string, on: boolean): Promise<State> {
  const u = await requireMain(), p = await db.getProfile(id)
  if (!p || isMain(p)) return { error: 'این حساب پیدا نشد.' }
  if (p.can_rank !== on) { await db.patchProfile(id, { can_rank: on }); await db.log(who(u), on ? 'rank_on' : 'rank_off', null, { user: p.name || p.email }) }
  revalidatePath('/admin', 'layout')
  return { ok: 'ثبت شد.' }
}
/** فقط ادمین اصلی: حذف کامل کارت با فایل‌ها و نسخه‌هایش. زیر پیام‌های قبلی تلگرام هم نوشته می‌شود که حذف شده. */
export async function deleteCard(id: string): Promise<State> {
  const u = await requireMain(), t = await db.getTask(id)
  if (t) {
    const sent = await db.listAllSent(t)
    await db.deleteTask(t)
    await db.log(who(u), 'task_deleted', null, { title: t.title, code: db.codeOf(t) })
    await markDeleted(t, sent)
  }
  revalidatePath('/', 'layout')
  return { ok: 'حذف شد.' }
}
/** فقط ادمین اصلی. ادمین‌های تازه در پنل و تلگرام خبر می‌گیرند و بریف برایشان می‌رود. */
export async function assignTask(id: string, adminIds: string[]): Promise<State> {
  const u = await requireMain(), t = await db.getTask(id)
  if (!t || !t.version) return { error: 'این تسک پیدا نشد.' }
  const admins = (await db.listAdmins()).filter(a => a.active && !isMain(a)), before = new Set((t.assignees ?? []).map(x => x.admin_id))
  const want = new Set(adminIds.filter(x => admins.some(a => a.id === x)))
  const add = admins.filter(a => want.has(a.id) && !before.has(a.id)), drop = [...before].filter(x => !want.has(x))
  for (const x of drop) { await db.unassign(id, x); await db.log(who(u), 'unassigned', id, { to: t.assignees!.find(a => a.admin_id === x)?.admin?.name ?? '' }) }
  for (const a of add) { await db.assign(id, a.id); await db.log(who(u), 'assigned', id, { to: a.name || a.email }) }
  await db.notify(add.map(a => a.id), 'assigned', id)
  let r: State = { ok: 'ثبت شد.' }
  if (add.length) { const d = await deliver(id, who(u)); if (!d.ok) r = { error: `ارجاع ثبت شد و در پنل دیده می‌شود، ولی به تلگرام نرسید: ${d.error}` } }
  else if (drop.length && !want.size) await db.patchTask(id, { delivery: null, delivery_error: null })
  if (add.length || drop.length) await refreshMessages((await db.getTask(id))!)
  revalidatePath('/admin/tasks'); revalidatePath(`/tasks/${id}`)
  return r
}
export async function markRead() { const u = await requireUser(); await db.readNotes(u.id); revalidatePath('/admin', 'layout') }
export async function connectMyTelegram(): Promise<{ url: string } | { error: string }> {
  const u = await requireAdmin()
  try { return { url: `https://t.me/${await botName()}?start=${await db.newLinkToken(u.id)}` } }
  catch (e) { return { error: e instanceof TelegramError ? e.message : 'لینک ساخته نشد. دوباره امتحان کنید.' } }
}
export async function addAdmin(_: State, f: FormData): Promise<State> {
  const u = await requireMain()
  const name = field(f, 'name').slice(0, 120), email = field(f, 'email').toLowerCase(), password = String(f.get('password') ?? '')
  if (!EMAIL.test(email)) return { error: 'ایمیل درست نیست.' }
  try {
    let p = await db.profileByEmail(email)
    if (p?.role === 'admin') return { error: 'این حساب همین الان ادمین است.' }
    const authId = p ? null : await db.authUserByEmail(email)
    if (authId) p = await db.insertProfile({ id: authId, email, name: name || email.split('@')[0], role: 'admin' })
    else if (p) await db.patchProfile(p.id, { role: 'admin', active: true, ...(name ? { name } : {}) })
    else {
      if (!name) return { error: 'این ایمیل هنوز حساب ندارد؛ نامش را هم بنویسید.' }
      const w = weak(password); if (w) return { error: 'این ایمیل هنوز حساب ندارد؛ یک رمز دست‌کم ۸ کاراکتری هم بگذارید.' }
      const c = await db.createUserAccount(email, password, name, 'admin')
      if (c === 'exists') return { error: 'حساب ساخته نشد. دوباره امتحان کنید.' }
      p = c
    }
    await db.log(who(u), 'admin_added', null, { user: name || p.name || email })
    revalidatePath('/admin', 'layout')
    return { ok: `${name || p.name || email} ادمین شد.` }
  } catch (e) { console.error(e); return { error: 'ادمین اضافه نشد. دوباره امتحان کنید.' } }
}
export async function removeAdmin(id: string) {
  const u = await requireMain(), p = await db.getProfile(id)
  if (!p || p.role !== 'admin' || isMain(p)) return
  await db.patchProfile(id, { role: 'publisher' })
  await db.log(who(u), 'admin_removed', null, { user: p.name })
  revalidatePath('/admin', 'layout')
}

/* ---------- ادمین اصلی ---------- */
export async function createUser(_: State, f: FormData): Promise<State> {
  const a = await requireMain()
  const name = field(f, 'name').slice(0, 120), email = field(f, 'email').toLowerCase(), password = String(f.get('password') ?? '')
  if (!name) return { error: 'نام ناشر را وارد کنید.' }
  if (!EMAIL.test(email)) return { error: 'ایمیل درست نیست.' }
  const w = weak(password); if (w) return { error: w }
  try {
    const p = await db.createUserAccount(email, password, name)
    if (p === 'exists') return { error: 'برای این ایمیل قبلاً حساب ساخته شده است.' }
    await db.log(who(a), 'user_created', null, { user: name })
  } catch (e) { console.error(e); return { error: 'حساب ساخته نشد. دوباره امتحان کنید.' } }
  revalidatePath('/admin')
  return { ok: `حساب ${name} ساخته شد.` }
}
export async function resetPassword(id: string, _: State, f: FormData): Promise<State> {
  const a = await requireMain(), p = await db.getProfile(id), password = String(f.get('password') ?? '')
  if (!p || isMain(p)) return { error: 'این حساب پیدا نشد.' }
  const w = weak(password); if (w) return { error: w }
  try { await db.setPassword(id, password) } catch (e) { console.error(e); return { error: 'رمز عوض نشد. دوباره امتحان کنید.' } }
  await db.log(who(a), 'password_reset', null, { user: p.name })
  return { ok: 'رمز جدید ثبت شد.' }
}
export async function toggleUser(id: string) {
  const a = await requireMain(), p = await db.getProfile(id)
  if (!p || isMain(p)) return
  await db.setActive(id, !p.active)
  await db.log(who(a), p.active ? 'user_disabled' : 'user_enabled', null, { user: p.name })
  revalidatePath('/admin', 'layout')
}
const tg = async (fn: () => Promise<string>): Promise<State> => {
  try { return { ok: await fn() } } catch (e) { if (!(e instanceof TelegramError)) console.error(e); return { error: e instanceof TelegramError ? e.message : 'انجام نشد. دوباره امتحان کنید.' } }
}
export async function saveChat(_: State, f: FormData): Promise<State> {
  const a = await requireMain()
  const id = toLatin(field(f, 'chat')).replace(/\s/g, '')
  if (!id) { await db.setSetting(CHAT_KEY, ''); await db.log(who(a), 'settings', null, { what: 'گروه تلگرام' }); revalidatePath('/admin/settings'); return { ok: 'گروه برداشته شد. تسک‌ها فقط به کسی می‌رسد که به او ارجاع شده.' } }
  if (!/^-\d{4,20}$/.test(id)) return { error: 'شناسه‌ی گروه با منفی شروع می‌شود؛ مثل ‎-1001234567890. افراد از «وصل کردن تلگرام من» در پنل خودشان وصل می‌شوند.' }
  return tg(async () => {
    await call('sendMessage', { chat_id: id, text: 'NavIQ به این گفتگو وصل شد. بریف‌های تازه اینجا فرستاده می‌شوند.' })
    await db.setSetting(CHAT_KEY, id); await db.log(who(a), 'settings', null, { what: 'مقصد تلگرام' })
    revalidatePath('/admin/settings')
    return 'ذخیره شد و یک پیام آزمایشی فرستادیم.'
  })
}
export async function connectBot(_: State): Promise<State> {
  const a = await requireMain()
  return tg(async () => {
    await call('setWebhook', { url: `${env.appUrl}/api/telegram`, secret_token: webhookSecret, allowed_updates: ['message', 'callback_query'] })
    await db.log(who(a), 'settings', null, { what: 'اتصال ربات' }); revalidatePath('/admin/settings')
    return 'ربات وصل شد.'
  })
}
