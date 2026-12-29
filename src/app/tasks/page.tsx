import type { Metadata } from 'next'
import { newTask } from '../actions'
import { Glyph } from '@/components/Icon'
import { Shell } from '@/components/Shell'
import { TaskList } from '@/components/TaskList'
import { requireUser } from '@/lib/auth'
import { listTasks } from '@/lib/db'

export const metadata: Metadata = { title: 'تسک‌های قبلی' }

export default async function Tasks() {
  const u = await requireUser(), tasks = await listTasks({ owner: u.id })
  return (
    <Shell user={u} area="publisher">
      <main className="page">
        <div className="page-head"><h1>تسک‌های قبلی</h1><form action={newTask}><button className="btn btn-go"><Glyph name="plus" size={16} /> تعریف تسک جدید</button></form></div>
        <TaskList tasks={tasks} />
      </main>
    </Shell>
  )
}
