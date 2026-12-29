import { downloadUrl } from '@/lib/db'

/** لینک فایل‌ها داخل PDF و CSV. توکن تصادفی و غیرقابل حدس است؛ هر کس لینک را داشته باشد فایل را می‌گیرد. */
export async function GET(_: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params
  const url = /^[\w-]{32}$/.test(token) ? await downloadUrl(token) : null
  return url ? new Response(null, { status: 302, headers: { location: url, 'cache-control': 'no-store' } })
    : new Response('این فایل دیگر در دسترس نیست.', { status: 404, headers: { 'content-type': 'text/plain; charset=utf-8' } })
}
