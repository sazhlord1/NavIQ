import Link from 'next/link'
import { newTask } from './actions'
import { Glyph } from '@/components/Icon'
import { Mascot } from '@/components/Mascot'
import { TopBar } from '@/components/TopBar'
import { requireUser } from '@/lib/auth'
import { listTasks } from '@/lib/db'
import { COLORS } from '@/lib/art'
import { fa } from '@/lib/fa'
import { progressOf, sanitize } from '@/lib/form'

export default async function Home() {
  const u = await requireUser()
  const tasks = await listTasks(u.id)
  const draft = tasks.find(t => !t.version && Object.keys(t.answers).length)
  const pct = draft ? progressOf(sanitize(draft.answers)).percent : 0
  return (
    <>
      <TopBar user={u} area="publisher" />
      <main className="home">
        <h1>سلام {u.name}، امروز چه کار کنیم؟</h1>
        <div className="doors">
          <form action={newTask}>
            <button className="door" style={{ '--c': COLORS.tomato } as React.CSSProperties}>
              <span className="door-art"><Mascot id="project" color="tomato" pose="wave" size="100%" /></span>
              <span className="door-text"><strong>تعریف تسک جدید</strong><span>فرم پروژه را مرحله‌به‌مرحله پر کنید و برای طراح بفرستید.</span></span>
              <span className="door-go"><Glyph name="next" size={26} /></span>
            </button>
          </form>
          <Link href="/tasks" className="door" style={{ '--c': COLORS.aqua } as React.CSSProperties}>
            <span className="door-art"><Mascot id="files" color="aqua" size="100%" delay={.6} /></span>
            <span className="door-text"><strong>تسک‌های قبلی</strong><span>{tasks.length ? `${fa(tasks.length)} تسک دارید. نتیجه و گرید هر کدام اینجاست.` : 'هنوز تسکی ندارید؛ اولی که ساخته شود اینجا می‌آید.'}</span></span>
            <span className="door-go"><Glyph name="next" size={26} /></span>
          </Link>
        </div>
        {draft && (
          <Link href={`/tasks/${draft.id}/edit`} className="resume">
            <span><strong>{draft.title || 'تسک بدون نام'}</strong> نیمه‌کاره مانده است.</span>
            <progress max={100} value={pct} aria-label="پیشرفت" /><span className="muted">٪{fa(pct)}</span><span className="link">ادامه دادن</span>
          </Link>)}
      </main>
    </>
  )
}
