import { currentUser, taskFor } from '@/lib/auth'
import { patchTask, saveAnswers } from '@/lib/db'
import { sanitize, SECTIONS } from '@/lib/form'

const SCREENS = new Set([...SECTIONS.flatMap(s => s.screens.map(x => x.id)), 'review'])

/** ذخیره‌ی خودکار */
export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const u = await currentUser()
  if (!u) return Response.json({ error: 'auth' }, { status: 401 })
  const t = await taskFor(u, (await params).id, 'write')
  if (!t) return Response.json({ error: 'not found' }, { status: 404 })
  const body = await req.json().catch(() => null) as { answers?: unknown; screen?: unknown } | null
  if (!body) return Response.json({ error: 'bad request' }, { status: 400 })
  const answers = sanitize(body.answers)
  const screen = typeof body.screen === 'string' && SCREENS.has(body.screen) ? body.screen : t.screen
  // جابه‌جایی بین مرحله‌ها نباید تسکِ ارسال‌شده را «ویرایش‌شده» نشان بدهد
  if (JSON.stringify(answers) === JSON.stringify(sanitize(t.answers))) await patchTask(t.id, { screen })
  else await saveAnswers(t.id, answers, screen)
  return Response.json({ ok: true })
}
