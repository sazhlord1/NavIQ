import { currentUser, taskFor } from '@/lib/auth'
import { listSubmissions } from '@/lib/db'
import { briefOf } from '@/lib/deliver'
import { fileName, toCsv, toJson } from '@/lib/export'
import { sanitize } from '@/lib/form'
import { toPdf } from '@/lib/pdf'

export const maxDuration = 60
const TYPES = { pdf: 'application/pdf', csv: 'text/csv; charset=utf-8', json: 'application/json; charset=utf-8' }

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const u = await currentUser()
  if (!u) return new Response('برای دانلود وارد شوید.', { status: 401 })
  const t = await taskFor(u, (await params).id, 'read')
  if (!t) return new Response('این تسک پیدا نشد.', { status: 404 })
  const f = new URL(req.url).searchParams.get('f') as keyof typeof TYPES
  if (!Object.hasOwn(TYPES, f ?? '')) return new Response('قالب ناشناخته است.', { status: 400 })
  const answers = sanitize(t.version ? (await listSubmissions(t.id))[0].answers : t.answers)
  const b = await briefOf(t, answers)
  const data = f === 'pdf' ? await toPdf(b) : f === 'csv' ? toCsv(b) : toJson(b)
  return new Response(new Uint8Array(data), {
    headers: {
      'content-type': TYPES[f], 'cache-control': 'private, no-store',
      'content-disposition': `attachment; filename="${b.code}.${f}"; filename*=UTF-8''${encodeURIComponent(`${fileName(b.code, b.title)}.${f}`)}`,
    },
  })
}
