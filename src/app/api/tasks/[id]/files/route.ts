import { currentUser, taskFor } from '@/lib/auth'
import { beginUpload, finishUpload, listFiles, removeFile, type FileRow } from '@/lib/db'
import { FILE_CATEGORIES, MAX_FILE_BYTES, type FileCategory } from '@/lib/form'

type Ctx = { params: Promise<{ id: string }> }
const MAX_FILES = 40
const fail = (error: string, status = 400) => Response.json({ error }, { status })
const view = (f: FileRow) => ({ id: f.id, category: f.category, name: f.name, size: f.size, url: `/d/${f.download_token}` })

async function open(req: Request, ctx: Ctx) {
  const u = await currentUser()
  if (!u) return { err: fail('دوباره وارد شوید.', 401) }
  const t = await taskFor(u, (await ctx.params).id, 'write')
  if (!t) return { err: fail('این تسک پیدا نشد.', 404) }
  return { t, body: (await req.json().catch(() => ({}))) as Record<string, unknown> }
}
/** ۱) اجازه‌ی آپلود مستقیم به فضای فایل */
export async function POST(req: Request, ctx: Ctx) {
  const { t, body, err } = await open(req, ctx); if (err) return err
  const { category, name, mime, size } = body
  if (typeof category !== 'string' || !Object.hasOwn(FILE_CATEGORIES, category) || typeof name !== 'string' || !name.trim() || typeof size !== 'number' || size <= 0) return fail('فایل درست نیست.')
  if (size > MAX_FILE_BYTES) return fail('حجم فایل بیشتر از ۵۰ مگابایت است؛ به‌جایش لینک بگذارید.')
  if ((await listFiles(t.id)).length >= MAX_FILES) return fail('سقف تعداد فایل‌های این تسک پر شده است.')
  // eslint-disable-next-line no-control-regex
  const clean = name.replace(/[\u0000-\u001f\u007f/\\]/g, ' ').trim().slice(-150)
  return Response.json(await beginUpload(t, category as FileCategory, clean, typeof mime === 'string' ? mime.slice(0, 100) : '', Math.round(size)))
}
/** ۲) پایان آپلود؛ وجود و حجم واقعی فایل روی سرور بررسی می‌شود */
export async function PATCH(req: Request, ctx: Ctx) {
  const { t, body, err } = await open(req, ctx); if (err) return err
  const f = await finishUpload(t.id, String(body.id ?? ''))
  return f ? Response.json(view(f)) : fail('فایل کامل نرسید. دوباره انتخابش کنید.')
}
export async function DELETE(req: Request, ctx: Ctx) {
  const { t, body, err } = await open(req, ctx); if (err) return err
  await removeFile(t.id, String(body.id ?? ''))
  return Response.json({ ok: true })
}
