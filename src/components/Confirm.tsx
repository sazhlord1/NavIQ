'use client'
import { useRef, useState, useTransition } from 'react'
import type { State } from '@/app/actions'
import { Note } from './Forms'
import { Glyph } from './Icon'

type Props = { label: string; icon?: string; className?: string; title: string; yes: string; no?: string; busyText: string; onYes: () => Promise<State>; children: React.ReactNode; name?: string }
/** دکمه‌ای که قبل از کار برگشت‌ناپذیر می‌پرسد. اگر کار انجام نشود، پنجره باز می‌ماند و علت را می‌گوید. */
export function Confirm({ label, icon, className = 'btn btn-quiet', title, yes, no = 'نه، بماند', busyText, onYes, children, name }: Props) {
  const box = useRef<HTMLDialogElement>(null), [s, setS] = useState<State>(null), [busy, go] = useTransition()
  const run = () => go(async () => {
    const r = await onYes().catch(() => ({ error: 'انجام نشد. اینترنت را بررسی کنید و دوباره بزنید.' }) as State)
    if (r?.error) setS(r); else box.current?.close()
  })
  return (
    <>
      <button type="button" className={className} onClick={() => { setS(null); box.current?.showModal() }}>{icon && <Glyph name={icon} size={16} />} {label}{name && <span className="sr"> {name}</span>}</button>
      <dialog ref={box} className="dialog" onCancel={e => { if (busy) e.preventDefault() }} onClick={e => { if (e.target === e.currentTarget && !busy) box.current?.close() }}>
        <div className="stack">
          <h2>{title}</h2><p>{children}</p><Note s={s} />
          <div className="row"><button type="button" className="btn btn-danger" disabled={busy} onClick={run}>{busy ? busyText : yes}</button><button type="button" className="btn btn-line" disabled={busy} onClick={() => box.current?.close()}>{no}</button></div>
        </div>
      </dialog>
    </>
  )
}
