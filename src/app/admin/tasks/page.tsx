import { TaskList } from '@/components/TaskList'
import { requireAdmin } from '@/lib/auth'
import { listTasks } from '@/lib/db'
export default async function AdminTasks() {
  await requireAdmin()
  const tasks = await listTasks()
  return <><h1>همه تسک‌ها</h1>{tasks.length ? <TaskList tasks={tasks} admin /> : <p className="muted">هنوز تسکی ساخته نشده است.</p>}</>
}
