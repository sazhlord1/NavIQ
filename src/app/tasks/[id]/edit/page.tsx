import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { Wizard } from '@/components/Wizard'
import { requireUser, taskFor } from '@/lib/auth'
import { listFiles } from '@/lib/db'
import { sanitize } from '@/lib/form'

export const metadata: Metadata = { title: 'فرم پروژه' }
export const maxDuration = 60

export default async function Edit({ params }: { params: Promise<{ id: string }> }) {
  const u = await requireUser(), t = await taskFor(u, (await params).id, 'open')
  if (!t) notFound()
  const files = await listFiles(t.id)
  return <Wizard key={t.id} taskId={t.id} initial={sanitize(t.answers)} screen={t.version ? 'review' : t.screen} mine={t.owner_id === u.id} owner={t.owner?.name || t.owner?.email || ''} rev={t.rev ?? ''} version={t.version} updatedAt={t.updated_at}
    files={files.map(f => ({ id: f.id, category: f.category, name: f.name, size: f.size, url: `/d/${f.download_token}` }))} />
}
