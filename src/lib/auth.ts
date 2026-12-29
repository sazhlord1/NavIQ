import 'server-only'
import { cache } from 'react'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { createServerClient } from '@supabase/ssr'
import { env, missingEnv } from './env'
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

/** پروفایل فعال کاربر، یا null. اولین ورود ADMIN_EMAIL خودش ادمین می‌شود؛ هر حساب بدون پروفایل رد می‌شود. */
export async function profileFor(user: { id: string; email?: string }): Promise<Profile | null> {
  let p = await getProfile(user.id)
  if (!p && user.email && user.email.toLowerCase() === env.adminEmail) p = await insertProfile({ id: user.id, email: user.email, name: 'ادمین', role: 'admin' })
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
export async function requireAdmin() { const u = await requireUser(); return u.role === 'admin' ? u : redirect('/') }

/** تسک فقط برای صاحبش یا (در حالت خواندن) ادمین. */
export async function taskFor(user: Profile, id: string, mode: 'read' | 'write'): Promise<Task | null> {
  const t = await getTask(id)
  return t && (t.owner_id === user.id || (mode === 'read' && user.role === 'admin')) ? t : null
}
