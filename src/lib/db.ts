import 'server-only'
import { randomBytes, randomUUID } from 'node:crypto'
import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { env } from './env'
import type { Completeness } from './complete'
import type { Status } from './status'
import { FILE_CATEGORIES, MAX_FILE_BYTES, type Answers, type FileCategory, type Priority } from './form'

/**
 * تنها جایی که با دیتابیس و فضای فایل حرف می‌زند. برای رفتن به سرور یا دیتابیس دیگر، همین فایل و auth.ts عوض می‌شود.
 * این توابع با service role کار می‌کنند و مالکیت را بررسی نمی‌کنند؛ صداکننده باید قبلش از auth.ts اجازه بگیرد.
 */
export type Profile = { id: string; email: string; name: string; role: 'admin' | 'publisher'; active: boolean; created_at: string; last_seen_at: string | null; telegram_id: string | null; telegram_name: string | null; tg_link_token: string | null; can_rank: boolean }
export type Assignee = { admin_id: string; admin: { name: string; email: string; telegram_id: string | null } | null }
export type Outcome = 'open' | 'success' | 'fail'
export type Task = {
  id: string; num: number; owner_id: string; title: string; content_type: string | null; deadline: string | null
  answers: Answers; screen: string | null; version: number; sent_at: string | null
  delivery: 'pending' | 'ok' | 'failed' | null; delivery_error: string | null; tg_chat_id: string | null; tg_message_id: number | null
  status: Status; outcome: Outcome
  /** درجه‌ی اهمیت آخرین نسخه‌ی ارسال‌شده */
  priority: Priority | null
  /** درصد تکمیل اطلاعات */
  score: number | null; score_detail: Completeness | null
  rev: string | null; created_at: string; updated_at: string; owner?: Pick<Profile, 'name' | 'email' | 'role' | 'can_rank'> | null; assignees?: Assignee[]
}
export type FileRow = { id: string; task_id: string; category: FileCategory; name: string; mime: string; size: number; path: string; ready: boolean; download_token: string; created_at: string }
export type Action =
  | 'login' | 'task_created' | 'task_sent' | 'task_resent' | 'delivery_failed' | 'outcome' | 'status' | 'measured' | 'rank_on' | 'rank_off' | 'grade' | 'draft_deleted' | 'task_deleted'
  | 'auto_grade' | 'assigned' | 'unassigned' | 'signup' | 'admin_added' | 'admin_removed' | 'telegram_linked'
  | 'user_created' | 'user_enabled' | 'user_disabled' | 'password_reset' | 'settings'
export type Activity = { id: number; actor_id: string | null; actor_label: string; task_id: string | null; action: Action; detail: Record<string, string>; created_at: string; task?: { num: number; title: string } | null }

export const codeOf = (t: { num: number }) => `NQ-${t.num}`

let client: SupabaseClient | null = null
export const admin = () => (client ??= createClient(env.url, env.service, { auth: { persistSession: false, autoRefreshToken: false } }))

const BUCKET = 'briefs'
function must<T>(r: { data: T; error: { message: string } | null }): T {
  if (r.error) throw new Error(`db: ${r.error.message}`)
  return r.data
}

/* ---------- کاربرها ---------- */
export const getProfile = async (id: string) => must(await admin().from('profiles').select('*').eq('id', id).maybeSingle()) as Profile | null
export const insertProfile = async (p: Pick<Profile, 'id' | 'email' | 'name' | 'role'>) =>
  must(await admin().from('profiles').insert(p).select('*').single()) as Profile
export const listProfiles = async () => must(await admin().from('profiles').select('*').order('created_at', { ascending: false })) as Profile[]
export const setActive = async (id: string, active: boolean) => { must(await admin().from('profiles').update({ active }).eq('id', id)) }
export const touch = async (id: string) => { await admin().from('profiles').update({ last_seen_at: new Date().toISOString() }).eq('id', id) }

export async function createUserAccount(email: string, password: string, name: string, role: Profile['role'] = 'publisher'): Promise<Profile | 'exists'> {
  const r = await admin().auth.admin.createUser({ email, password, email_confirm: true })
  if (r.error) {
    if (r.error.code === 'email_exists' || r.error.status === 422) return 'exists'
    throw new Error(`auth: ${r.error.message}`)
  }
  try { return await insertProfile({ id: r.data.user.id, email, name, role }) }
  catch (e) { await admin().auth.admin.deleteUser(r.data.user.id); throw e }
}
export async function setPassword(id: string, password: string) {
  const r = await admin().auth.admin.updateUserById(id, { password })
  if (r.error) throw new Error(`auth: ${r.error.message}`)
}

export const profileByEmail = async (email: string) => must(await admin().from('profiles').select('*').eq('email', email).maybeSingle()) as Profile | null
export const mainAdmin = () => profileByEmail(env.adminEmail)
export const profileByTelegram = async (id: string) => must(await admin().from('profiles').select('*').eq('telegram_id', id).maybeSingle()) as Profile | null
export const listAdmins = async () => must(await admin().from('profiles').select('*').eq('role', 'admin').order('created_at')) as Profile[]
export async function patchProfile(id: string, patch: Partial<Profile>) { must(await admin().from('profiles').update(patch).eq('id', id)) }
/** شناسه‌ی حسابی که در Supabase هست ولی هنوز وارد NavIQ نشده */
export async function authUserByEmail(email: string) {
  for (let page = 1; page <= 20; page++) {
    const r = await admin().auth.admin.listUsers({ page, perPage: 200 })
    if (r.error) throw new Error(`auth: ${r.error.message}`)
    const u = r.data.users.find(x => x.email?.toLowerCase() === email)
    if (u) return u.id
    if (r.data.users.length < 200) return null
  }
  return null
}
/** رمز یک‌بارمصرف لینک t.me/bot?start=... */
export async function newLinkToken(id: string) { const t = randomBytes(18).toString('base64url'); await patchProfile(id, { tg_link_token: t }); return t }
export async function linkTelegram(token: string, tgId: string, name: string): Promise<Profile | null> {
  const p = must(await admin().from('profiles').select('*').eq('tg_link_token', token).maybeSingle()) as Profile | null
  if (!p || !p.active) return null
  must(await admin().from('profiles').update({ telegram_id: null, telegram_name: null }).eq('telegram_id', tgId))
  await patchProfile(p.id, { telegram_id: tgId, telegram_name: name, tg_link_token: null })
  return p
}

/* ---------- تسک‌ها ---------- */
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const WITH_OWNER = '*, owner:profiles!tasks_owner_id_fkey(name,email,role,can_rank), assignees:task_assignees(admin_id, admin:profiles(name,email,telegram_id))'
export const getTask = async (id: string) => uuid.test(id)
  ? must(await admin().from('tasks').select(WITH_OWNER).eq('id', id).maybeSingle()) as Task | null : null
/** by: تسک‌های یک ناشر، یا تسک‌های ارجاع‌شده به یک ادمین؛ بدون آن همه‌ی تسک‌ها. */
export async function listTasks(by: { owner?: string; assignee?: string } = {}) {
  let q = admin().from('tasks').select(WITH_OWNER).order('updated_at', { ascending: false }).limit(1000)
  if (by.owner) q = q.eq('owner_id', by.owner)
  if (by.assignee) {
    const mine = must(await admin().from('task_assignees').select('task_id').eq('admin_id', by.assignee)) as { task_id: string }[]
    if (!mine.length) return []
    q = q.in('id', mine.map(x => x.task_id))
  }
  return must(await q) as Task[]
}
/** پیش‌نویس دست‌نخورده‌ی قبلی را دوباره می‌دهد تا تسک خالی روی هم جمع نشود. */
export async function createDraft(ownerId: string) {
  const empty = must(await admin().from('tasks').select('*').eq('owner_id', ownerId).eq('version', 0).eq('answers', '{}').limit(1)) as Task[]
  if (empty[0]) return { task: empty[0], fresh: false }
  return { task: must(await admin().from('tasks').insert({ owner_id: ownerId }).select('*').single()) as Task, fresh: true }
}
export async function patchTask(id: string, patch: Partial<Task>) { must(await admin().from('tasks').update(patch).eq('id', id)) }
/** rev: شناسه‌ی آخرین کسی که فرم را ذخیره کرده */
export async function saveAnswers(id: string, answers: Answers, screen: string | null, rev: string | null) {
  const s = (v: unknown) => typeof v === 'string' ? v : null
  await patchTask(id, { answers, screen, rev, title: (s(answers.q01_name) ?? '').trim(), content_type: s(answers.q02_content_type), deadline: s(answers.q_deadline), updated_at: new Date().toISOString() })
}
export async function recordSubmission(id: string, expected: number) {
  return must(await admin().rpc('record_submission', { p_task: id, p_expected: expected })) as number | null
}
export type Submission = { version: number; answers: Answers; created_at: string }
export const listSubmissions = async (taskId: string) =>
  must(await admin().from('submissions').select('version,answers,created_at').eq('task_id', taskId).order('version', { ascending: false })) as Submission[]
/** حذف کامل. اول ردیف پاک می‌شود، بعد فایل‌ها؛ تا اگر دیتابیس خطا داد چیزی از دست نرود. */
export async function deleteTask(task: Task) {
  const paths = (await listFiles(task.id, true)).map(f => f.path)
  must(await admin().from('tasks').delete().eq('id', task.id))
  if (paths.length) { const r = await admin().storage.from(BUCKET).remove(paths); if (r.error) console.error('storage', r.error.message) }
}
/** پاسخ‌ها را به آخرین نسخه‌ی ارسال‌شده برمی‌گرداند و فایل‌های بعد از آن را برمی‌دارد. */
export async function discardChanges(task: Task) {
  const last = (await listSubmissions(task.id))[0]
  if (!last || !task.sent_at) return
  await saveAnswers(task.id, last.answers, null, randomUUID())
  await patchTask(task.id, { updated_at: task.sent_at })
  for (const f of await listFiles(task.id, true)) if (+new Date(f.created_at) > +new Date(task.sent_at)) await removeFile(task.id, f.id)
}

/* ---------- ارجاع، پیام‌های تلگرام، اعلان ---------- */
export async function assign(taskId: string, adminId: string) {
  must(await admin().from('task_assignees').upsert({ task_id: taskId, admin_id: adminId }, { onConflict: 'task_id,admin_id', ignoreDuplicates: true }))
}
export async function unassign(taskId: string, adminId: string) { must(await admin().from('task_assignees').delete().eq('task_id', taskId).eq('admin_id', adminId)) }

export type Sent = { chat_id: string; message_id: number }
export const listSent = async (taskId: string, version: number) => must(await admin().from('deliveries').select('chat_id,message_id').eq('task_id', taskId).eq('version', version)) as Sent[]
export async function listAllSent(t: Task): Promise<Sent[]> {
  const all = must(await admin().from('deliveries').select('chat_id,message_id').eq('task_id', t.id)) as Sent[]
  return t.tg_chat_id && t.tg_message_id && !all.some(s => s.message_id === t.tg_message_id) ? [...all, { chat_id: t.tg_chat_id, message_id: t.tg_message_id }] : all
}
export async function recordSent(taskId: string, version: number, s: Sent) {
  must(await admin().from('deliveries').upsert({ task_id: taskId, version, ...s }, { onConflict: 'task_id,version,chat_id' }))
}
export type NoteKind = 'new_task' | 'resent' | 'assigned'
export type Note = { id: number; kind: NoteKind; task_id: string | null; created_at: string; task: { num: number; title: string } | null }
export async function notify(userIds: string[], kind: NoteKind, taskId: string) {
  if (!userIds.length) return
  const r = await admin().from('notifications').insert([...new Set(userIds)].map(user_id => ({ user_id, kind, task_id: taskId })))
  if (r.error) console.error('notify', r.error.message)
}
export const unreadNotes = async (userId: string) =>
  must(await admin().from('notifications').select('id,kind,task_id,created_at, task:tasks(num,title)').eq('user_id', userId).is('read_at', null).order('created_at', { ascending: false }).limit(50)) as unknown as Note[]
export async function readNotes(userId: string, taskId?: string) {
  let q = admin().from('notifications').update({ read_at: new Date().toISOString() }).eq('user_id', userId).is('read_at', null)
  if (taskId) q = q.eq('task_id', taskId)
  must(await q)
}

/* ---------- فایل‌ها ---------- */
export async function listFiles(taskId: string, all = false) {
  let q = admin().from('files').select('*').eq('task_id', taskId).order('created_at')
  if (!all) q = q.eq('ready', true)
  return must(await q) as FileRow[]
}
export async function beginUpload(task: Task, category: FileCategory, name: string, mime: string, size: number) {
  const ext = /\.([a-z0-9]{1,8})$/i.exec(name)?.[1].toLowerCase()
  const id = randomUUID()
  const path = `${codeOf(task)}/${FILE_CATEGORIES[category].folder}/${id}${ext ? `.${ext}` : ''}`
  const signed = await admin().storage.from(BUCKET).createSignedUploadUrl(path)
  if (signed.error) throw new Error(`storage: ${signed.error.message}`)
  must(await admin().from('files').insert({ id, task_id: task.id, category, name, mime, size, path, download_token: randomBytes(24).toString('base64url') }))
  return { id, url: signed.data.signedUrl }
}
export async function finishUpload(taskId: string, id: string): Promise<FileRow | null> {
  if (!uuid.test(id)) return null
  const f = must(await admin().from('files').select('*').eq('id', id).eq('task_id', taskId).maybeSingle()) as FileRow | null
  if (!f) return null
  const info = await admin().storage.from(BUCKET).info(f.path)
  if (info.error) return null
  const size = info.data.size ?? f.size
  if (size > MAX_FILE_BYTES) { await removeFile(taskId, id); return null }
  return must(await admin().from('files').update({ ready: true, size }).eq('id', id).select('*').single()) as FileRow
}
export async function removeFile(taskId: string, id: string) {
  if (!uuid.test(id)) return
  const f = must(await admin().from('files').delete().eq('id', id).eq('task_id', taskId).select('path')) as { path: string }[]
  if (f[0]) await admin().storage.from(BUCKET).remove([f[0].path])
}
export async function downloadUrl(token: string) {
  const f = must(await admin().from('files').select('*').eq('download_token', token).eq('ready', true).maybeSingle()) as FileRow | null
  if (!f) return null
  const r = await admin().storage.from(BUCKET).createSignedUrl(f.path, 300, { download: f.name })
  return r.data?.signedUrl ?? null
}

/* ---------- تاریخچه و تنظیمات ---------- */
/** سقف ساده برای ثبت‌نام پشت‌سرهم از یک نشانی */
export async function recentSignups(ip: string) {
  const r = await admin().from('activity').select('id', { count: 'exact', head: true }).eq('action', 'signup').eq('detail->>ip', ip).gte('created_at', new Date(Date.now() - 3_600_000).toISOString())
  return r.count ?? 0
}
export async function log(actor: { id: string | null; label: string }, action: Action, taskId: string | null = null, detail: Record<string, string> = {}) {
  const r = await admin().from('activity').insert({ actor_id: actor.id, actor_label: actor.label, task_id: taskId, action, detail })
  if (r.error) console.error('activity', r.error.message)
}
export async function listActivity(f: { actorId?: string; taskId?: string; limit?: number } = {}) {
  let q = admin().from('activity').select('*, task:tasks(num,title)').order('created_at', { ascending: false }).limit(f.limit ?? 100)
  if (f.actorId) q = q.eq('actor_id', f.actorId)
  if (f.taskId) q = q.eq('task_id', f.taskId)
  return must(await q) as Activity[]
}
export const getSetting = async (key: string) => (must(await admin().from('settings').select('value').eq('key', key).maybeSingle()) as { value: string } | null)?.value ?? ''
export const setSetting = async (key: string, value: string) => { must(await admin().from('settings').upsert({ key, value })) }
