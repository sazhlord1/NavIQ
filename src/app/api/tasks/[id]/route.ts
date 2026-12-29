import { currentUser, taskFor } from '@/lib/auth'
import { patchTask, saveAnswers } from '@/lib/db'
import { sanitize, SECTIONS } from '@/lib/form'

const SCREENS = new Set([...SECTIONS.flatMap(s => s.screens.map(x => x.id)), 'review'])

/** ذخیره‌ی خودکار */
export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const u = await currentUser()
  if (!u) return Response.json({ error: 'auth' }, { status: 401 })
  const t = await taskFor(u, (await params).id, 'open')
  if (!t) return Response.json({ error: 'not found' }, { status: 404 })
  const body = await req.json().catch(() => null) as { answers?: unknown; screen?: unknown; base?: unknown; session?: unknown } | null
  if (!body) return Response.json({ error: 'bad request' }, { status: 400 })
  const answers = sanitize(body.answers)
  const screen = typeof body.screen === 'string' && SCREENS.has(body.screen) ? body.screen : t.screen
  // جابه‌جایی بین مرحله‌ها نباید تسکِ ارسال‌شده را «ویرایش‌شده» نشان بدهد
  if (JSON.stringify(answers) === JSON.stringify(sanitize(t.answers))) await patchTask(t.id, { screen })
  else {
    // از وقتی این فرم باز شده، کس دیگری همین تسک را تغییر داده است
    if (typeof body.base === 'string' && ![body.base, body.session].includes(t.rev ?? '')) return Response.json({ error: 'conflict' }, { status: 409 })
    await saveAnswers(t.id, answers, screen, typeof body.session === 'string' ? body.session.slice(0, 60) : t.rev)
  }
  return Response.json({ ok: true })
}
