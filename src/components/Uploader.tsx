'use client'
import { useRef, useState } from 'react'
import { FILE_CATEGORIES, linksKey, MAX_FILE_BYTES, MAX_LINKS, safeUrl, type FileCategory } from '@/lib/form'
import { fa, faError, faSize } from '@/lib/fa'
import { Glyph, OptionIcon } from './Icon'
import type { FieldCtx } from './Fields'

export type UFile = { id: string; category: FileCategory; name: string; size: number; url: string }
type Job = { key: string; name: string; pct: number }

export function Uploader({ category, ctx }: { category: FileCategory; ctx: FieldCtx }) {
  const { taskId, files, setFiles, answers, set } = ctx
  const mine = files.filter(f => f.category === category)
  const links = (answers[linksKey(category)] ?? []) as string[]
  const [jobs, setJobs] = useState<Job[]>([]), [error, setError] = useState(''), [over, setOver] = useState(false), [link, setLink] = useState('')
  const pick = useRef<HTMLInputElement>(null), replacing = useRef<string | null>(null)
  const api = async (method: string, body: object) => {
    const r = await fetch(`/api/tasks/${taskId}/files`, { method, headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }).catch(() => null)
    const j = await r?.json().catch(() => null)
    if (!r?.ok) throw new Error(j?.error ?? faError)
    return j
  }
  const remove = async (id: string) => { setError(''); try { await api('DELETE', { id }); setFiles(x => x.filter(f => f.id !== id)) } catch (e) { setError((e as Error).message) } }

  async function upload(list: File[]) {
    setError('')
    const old = replacing.current; replacing.current = null
    for (const file of old ? list.slice(0, 1) : list) {
      if (file.size > MAX_FILE_BYTES) { setError(`«${file.name}» بیشتر از ۵۰ مگابایت است؛ به‌جایش لینک بگذارید.`); continue }
      if (!file.size) { setError(`«${file.name}» خالی است.`); continue }
      const key = `${file.name}-${Math.random()}`
      setJobs(j => [...j, { key, name: file.name, pct: 0 }])
      try {
        const { id, url } = await api('POST', { category, name: file.name, mime: file.type, size: file.size })
        await new Promise<void>((ok, no) => {
          const x = new XMLHttpRequest(), body = new FormData()
          body.append('cacheControl', '3600'); body.append('', file)
          x.open('PUT', url); x.setRequestHeader('x-upsert', 'false')
          x.upload.onprogress = e => setJobs(j => j.map(q => q.key === key ? { ...q, pct: Math.round(e.loaded / e.total * 100) } : q))
          x.onload = () => x.status < 300 ? ok() : no(new Error('آپلود کامل نشد. دوباره انتخابش کنید یا لینک بگذارید.'))
          x.onerror = () => no(new Error('آپلود قطع شد. اینترنت را بررسی کنید یا به‌جای فایل لینک بگذارید.'))
          x.send(body)
        })
        const f = await api('PATCH', { id }) as UFile
        setFiles(x => [...x, f])
        if (old) await remove(old)
      } catch (e) { setError((e as Error).message) }
      setJobs(j => j.filter(q => q.key !== key))
    }
  }
  const addLink = () => {
    const u = safeUrl(link)
    if (!u) return setError('لینک درست نیست؛ مثل https://drive.google.com/... وارد کنید.')
    setError(''); setLink('')
    if (!links.includes(u)) set(linksKey(category), [...links, u])
  }
  return (
    <div className="up" data-over={over}
      onDragOver={e => { e.preventDefault(); setOver(true) }} onDragLeave={e => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setOver(false) }}
      onDrop={e => { e.preventDefault(); setOver(false); void upload([...e.dataTransfer.files]) }}>
      <div className="up-drop">
        <OptionIcon name={FILE_CATEGORIES[category].icon} i={Object.keys(FILE_CATEGORIES).indexOf(category)} />
        <button type="button" className="btn btn-line" onClick={() => pick.current?.click()}>انتخاب فایل</button>
        <span className="up-hint">یا فایل را همین‌جا رها کنید</span>
        <input ref={pick} type="file" multiple hidden onChange={e => { const l = [...e.target.files ?? []]; e.target.value = ''; if (l.length) void upload(l); else replacing.current = null }} />
      </div>
      {links.length < MAX_LINKS && (
        <div className="up-link">
          <input className="input input-ltr" dir="ltr" type="url" placeholder="https://" aria-label={`لینک ${FILE_CATEGORIES[category].title}`} value={link} onChange={e => setLink(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addLink() } }} />
          <button type="button" className="btn btn-line" disabled={!link.trim()} onClick={addLink}>افزودن لینک</button>
        </div>)}
      {error && <p className="q-err" role="alert">{error}</p>}
      {(mine.length > 0 || jobs.length > 0 || links.length > 0) && (
        <ul className="up-list">
          {mine.map(f => (
            <li key={f.id}><Glyph name="doc" size={18} /><a href={f.url} className="up-name" dir="auto">{f.name}</a><span className="up-meta">{(/\.(\w{1,5})$/.exec(f.name)?.[1] ?? 'فایل').toUpperCase()}، {faSize(f.size)}</span>
              <button type="button" className="round" aria-label={`جایگزینی ${f.name}`} title="جایگزینی" onClick={() => { replacing.current = f.id; pick.current?.click() }}><Glyph name="swap" size={16} /></button>
              <button type="button" className="round" aria-label={`حذف ${f.name}`} title="حذف" onClick={() => remove(f.id)}><Glyph name="trash" size={16} /></button></li>))}
          {jobs.map(j => <li key={j.key}><Glyph name="doc" size={18} /><span className="up-name" dir="auto">{j.name}</span><progress max={100} value={j.pct} aria-label="پیشرفت آپلود" /><span className="up-meta">٪{fa(j.pct)}</span></li>)}
          {links.map(l => (
            <li key={l}><Glyph name="link" size={18} /><a className="up-name" dir="ltr" href={l} target="_blank" rel="noopener noreferrer">{l}</a>
              <button type="button" className="round" aria-label="حذف لینک" title="حذف" onClick={() => { const r = links.filter(x => x !== l); set(linksKey(category), r.length ? r : undefined) }}><Glyph name="trash" size={16} /></button></li>))}
        </ul>)}
    </div>
  )
}
