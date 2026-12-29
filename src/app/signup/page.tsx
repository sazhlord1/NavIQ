import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { SignupForm } from '@/components/Forms'
import { LoginArt } from '@/components/LoginArt'
import { Logo } from '@/components/Logo'
import { currentUser } from '@/lib/auth'

export const metadata: Metadata = { title: 'ثبت‌نام' }
export const dynamic = 'force-dynamic'

export default async function Signup() {
  if (await currentUser()) redirect('/')
  return (
    <main className="login" data-area="publisher">
      <section className="login-form">
        <Logo motion />
        <h1>یک حساب بسازید و اولین بریف را بفرستید</h1>
        <SignupForm />
        <p className="muted">حساب دارید؟ <Link className="link" href="/login">وارد شوید</Link></p>
      </section>
      <LoginArt />
    </main>
  )
}
