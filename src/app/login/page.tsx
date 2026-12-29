import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { LoginForm } from '@/components/Forms'
import { Logo } from '@/components/Logo'
import { Mascot } from '@/components/Mascot'
import { currentUser } from '@/lib/auth'
import { missingEnv } from '@/lib/env'

export const metadata: Metadata = { title: 'ورود' }
export const dynamic = 'force-dynamic'

export default async function Login() {
  const missing = missingEnv()
  const u = missing.length ? null : await currentUser()
  if (u) redirect(u.role === 'admin' ? '/admin' : '/')
  return (
    <main className="login">
      <section className="login-form">
        <Logo />
        <h1>بریف پروژه را بسازید، طراح منتظر است</h1>
        {missing.length
          ? <div className="note note-bad"><strong>راه‌اندازی کامل نشده است</strong><span>این متغیرها روی سرور تنظیم نشده‌اند:</span><ul dir="ltr">{missing.map(k => <li key={k}><code>{k}</code></li>)}</ul></div>
          : <LoginForm />}
        <p className="muted">حساب ندارید؟ مدیر NavIQ برایتان می‌سازد.</p>
      </section>
      <section className="login-art" aria-hidden="true">
        <Mascot id="platforms" color="aqua" pose="idle" delay={.3} size="100%" /><Mascot id="edge" color="sun" pose="wave" size="100%" /><Mascot id="rights" color="leaf" delay={.9} size="100%" />
        <Mascot id="project" color="tomato" pose="wave" delay={.5} size="100%" /><Mascot id="contact" color="bubble" delay={1.1} size="100%" /><Mascot id="deadline" color="cobalt" pose="cheer" delay={.2} size="100%" />
        <Mascot id="extra" color="grape" pose="walk" delay={.7} size="100%" /><Mascot id="finance" color="lime" delay={.1} size="100%" /><Mascot id="sponsorship" color="tangerine" pose="wave" delay={1.3} size="100%" />
      </section>
    </main>
  )
}
