import { currentUser } from '@/lib/auth'
import { unreadNotes } from '@/lib/db'
export async function GET() {
  const u = await currentUser()
  return u ? Response.json({ unread: (await unreadNotes(u.id)).length }, { headers: { 'cache-control': 'no-store' } }) : Response.json({ error: 'auth' }, { status: 401 })
}
