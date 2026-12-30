import 'server-only'
import { cache } from 'react'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { createServerClient } from '@supabase/ssr'
import { env, missingEnv } from './env'
import { sanitize, type Answers } from './form'
import { getProfile, getTask, insertProfile, touch, type Profile, type Task } from './db'

/** کلاینت ورود، فقط روی سرور؛ نشست در کوکی نگه داشته می‌شود. مرورگر هیچ‌وقت مستقیم به Supabase Auth وصل نمی‌شود. */
export async function session() {
  const jar = await cookies()
  return createServerClient(env.url, env.service, {
    cookieOptions: { httpOnly: true, sameSite: 'lax', secure: env.appUrl.startsWith('https:') },
    cookies: {
      getAll: () => jar.getAll(),
      // در Server Component کوکی نوشتنی نیست؛ تازه‌سازی نشست در proxy.ts انجام می‌شود
      setAll: list => { try { list.forEach(c => jar.set(c.name, c.value, c.options)) } catch {} },
    },
  })
}

/** پروفایل فعال کاربر، یا null. اولین ورود ADMIN_EMAIL ادمین اصلی می‌شود؛ بقیه ناشرند تا ادمین اصلی نقششان را عوض کند. */
export async function profileFor(user: { id: string; email?: string }): Promise<Profile | null> {
  let p = await getProfile(user.id)
  if (!p && user.email) {
    const email = user.email.toLowerCase(), main = email === env.adminEmail
    p = await insertProfile({ id: user.id, email, name: main ? 'ادمین' : email.split('@')[0], role: main ? 'admin' : 'publisher' })
  }
  return p?.active ? p : null
}

export const currentUser = cache(async (): Promise<Profile | null> => {
  if (missingEnv().length) return null
  const { data } = await (await session()).auth.getUser()
  if (!data.user) return null
  const p = await profileFor(data.user)
  if (p && (!p.last_seen_at || Date.now() - +new Date(p.last_seen_at) > 5 * 60_000)) await touch(p.id)
  return p
})
export async function requireUser() { return (await currentUser()) ?? redirect('/login') }
/** ادمین اصلی: تنها کسی که ارجاع می‌دهد، ادمین اضافه می‌کند و تنظیمات را می‌بیند. */
export const isMain = (u: Pick<Profile, 'role' | 'email'>) => u.role === 'admin' && u.email.toLowerCase() === env.adminEmail
export async function requireMain() { const u = await requireAdmin(); return isMain(u) ? u : redirect('/admin/tasks') }
export async function requireAdmin() { const u = await requireUser(); return u.role === 'admin' ? u : redirect('/') }

export const canManage = (user: Profile, t: Task) => isMain(user) || (user.role === 'admin' && !!t.assignees?.some(x => x.admin_id === user.id))

/** open: دیدن و ویرایش فرم، برای صاحب تسک، ادمین اصلی و ادمینی که تسک به او ارجاع شده. own: کارهایی که فقط به صاحبش مربوط است. */
export async function taskFor(user: Profile, id: string, mode: 'open' | 'own'): Promise<Task | null> {
  const t = await getTask(id)
  return t && (t.owner_id === user.id || (mode === 'open' && canManage(user, t))) ? t : null
}

/** چه کسی درجه‌ی اهمیت بریف خودش را مشخص می‌کند: ادمین اصلی، و هر کس که ادمین اصلی برایش روشن کرده باشد. */
export const mayRank = (p?: Pick<Profile, 'role' | 'email' | 'can_rank'> | null) => !!p && (p.can_rank || isMain(p))
/** پاسخ‌های مجاز یک تسک. اجازه‌ی تعیین اهمیت همیشه از صاحب تسک خوانده می‌شود، نه از چیزی که مرورگر فرستاده. */
export const answersOf = (t: Task, raw: unknown = t.answers): Answers => sanitize({ ...(raw && typeof raw === 'object' ? raw : {}), can_rank: mayRank(t.owner) ? 'yes' : '' })
