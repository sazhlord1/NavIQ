import { NextResponse, type NextRequest } from 'next/server'
import { createServerClient } from '@supabase/ssr'

/** نشست را تازه نگه می‌دارد. بررسی دسترسی اینجا نیست؛ هر صفحه و هر مسیر خودش آن را انجام می‌دهد. */
export async function proxy(req: NextRequest) {
  let res = NextResponse.next({ request: req })
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  if (!url || !key || !req.cookies.getAll().some(c => c.name.startsWith('sb-'))) return res
  const s = createServerClient(url, key, {
    cookieOptions: { httpOnly: true, sameSite: 'lax', secure: req.nextUrl.protocol === 'https:' },
    cookies: {
      getAll: () => req.cookies.getAll(),
      setAll: list => {
        list.forEach(c => req.cookies.set(c.name, c.value))
        res = NextResponse.next({ request: req })
        list.forEach(c => res.cookies.set(c.name, c.value, c.options))
      },
    },
  })
  await s.auth.getUser()
  return res
}
export const config = { matcher: ['/((?!_next/|api/telegram|d/|.*\\.(?:svg|png|ico|woff2|webmanifest)$).*)'] }
