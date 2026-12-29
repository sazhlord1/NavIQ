import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { LoginForm } from '@/components/Forms'
import { Logo } from '@/components/Logo'
import { LoginArt } from '@/components/LoginArt'
import { currentUser } from '@/lib/auth'
import { missingEnv } from '@/lib/env'

export const metadata: Metadata = { title: 'ورود' }
export const dynamic = 'force-dynamic'

export default async function Login() {
  const missing = missingEnv()
  const u = missing.length ? null : await currentUser()
  if (u) redirect(u.role === 'admin' ? '/admin' : '/')
  return (
    <main className="login" data-area="publisher">
      <section className="login-form">
        <Logo motion />
        <h1>بریف پروژه را بسازید، طراح منتظر است</h1>
        {missing.length
          ? <div className="note note-bad"><strong>راه‌اندازی کامل نشده است</strong><span>این متغیرها روی سرور تنظیم نشده‌اند:</span><ul dir="ltr">{missing.map(k => <li key={k}><code>{k}</code></li>)}</ul></div>
          : <LoginForm />}
        <p className="muted">حساب ندارید؟ <Link className="link" href="/signup">ثبت‌نام کنید</Link></p>
      </section>
      <LoginArt />
    </main>
  )
}
