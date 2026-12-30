'use client'
import { useRouter } from 'next/navigation'
import { createContext, useContext, useOptimistic, useRef, useState, useTransition } from 'react'
import { moveCard, type State } from '@/app/actions'
import { fa } from '@/lib/fa'
import { STATUS, type Status } from '@/lib/status'
import { Glyph } from './Icon'

const COLUMNS = Object.keys(STATUS) as Status[]
export type BoardCard = { id: string; status: Status; title: string; draft: boolean; fresh: boolean; node: React.ReactNode }
type Move = (id: string, to: Status) => void
const Ctx = createContext<{ move: Move; at: (id: string) => Status | undefined } | null>(null)

/** بورد سه‌ستونه. ادمین کارت را می‌کشد؛ روی موبایل و با صفحه‌کلید همان کار با منوی وضعیتِ روی کارت انجام می‌شود. */
export function Board({ cards, canMove, foot }: { cards: BoardCard[]; canMove: boolean; foot?: React.ReactNode }) {
  const [shown, place] = useOptimistic(cards, (list, m: { id: string; to: Status }) => list.map(c => c.id === m.id ? { ...c, status: m.to } : c))
  const [, go] = useTransition(), router = useRouter()
  const [drag, setDrag] = useState<string | null>(null), [over, setOver] = useState<Status | null>(null), [note, setNote] = useState<{ bad?: boolean; text: string } | null>(null)
  const grip = useRef(true)
  const move: Move = (id, to) => {
    const c = shown.find(x => x.id === id)
    if (!c || c.status === to) return
    setNote(null)
    go(async () => {
      place({ id, to })
      const r = await moveCard(id, to).catch(() => ({ error: 'کارت جابه‌جا نشد. اینترنت را بررسی کنید و دوباره امتحان کنید.' }) as State)
      setNote(r?.error ? { bad: true, text: r.error } : { text: `«${c.title}» به ${STATUS[to]} رفت.` })
      router.refresh()
    })
  }
  const end = () => { setDrag(null); setOver(null) }
  return (
    <Ctx.Provider value={{ move, at: id => shown.find(c => c.id === id)?.status }}>
      <p className={note?.bad ? 'msg msg-bad' : 'sr'} role={note?.bad ? 'alert' : 'status'}>{note?.text}</p>
      <div className="board" data-drag={!!drag}>
        {COLUMNS.map(s => {
          const list = shown.filter(c => c.status === s)
          return (
            <section key={s} className={`col col-${s}`} data-over={over === s && shown.find(c => c.id === drag)?.status !== s}
              onDragOver={e => { if (!drag) return; e.preventDefault(); e.dataTransfer.dropEffect = 'move'; if (over !== s) setOver(s) }}
              onDragLeave={e => { if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setOver(o => o === s ? null : o) }}
              onDrop={e => { if (!drag) return; e.preventDefault(); move(drag, s); end() }}>
              <header><h2 dir="ltr">{STATUS[s]}</h2><span className="count">{fa(list.length)}</span></header>
              {list.length ? <ul>{list.map(c => {
                const free = canMove && !c.draft
                return (
                  <li key={c.id} className={`task ${c.fresh ? 'task-new' : ''}`} draggable={free} data-free={free} data-lift={drag === c.id}
                    onPointerDown={e => { grip.current = !(e.target as Element).closest('button, select, input, dialog') }}
                    onDragStart={e => { if (!free || !grip.current) return e.preventDefault(); e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', c.title); setDrag(c.id) }}
                    onDragEnd={end}>{c.node}</li>)
              })}</ul> : <p className="col-empty">{drag ? 'کارت را اینجا رها کنید' : 'هنوز تسکی نیست'}</p>}
              {s === 'backlog' && foot}
            </section>)
        })}
      </div>
    </Ctx.Provider>
  )
}

/** وضعیت کارت؛ روی بورد همراه کارت حرکت می‌کند و در صفحه‌ی تسک مستقل کار می‌کند. */
export function StatusPicker({ id, value, title }: { id: string; value: Status; title: string }) {
  const board = useContext(Ctx), [own, setOwn] = useState(value), [bad, setBad] = useState(false), [busy, go] = useTransition(), router = useRouter()
  const v = board ? board.at(id) ?? value : own
  const pick = (to: Status) => {
    if (board) return board.move(id, to)
    setOwn(to); setBad(false)
    go(async () => { const r = await moveCard(id, to).catch(() => ({ error: 'x' }) as State); if (r?.error) { setOwn(value); setBad(true) } router.refresh() })
  }
  return (
    <label className={`outcome status-${v}`}><span className="sr">وضعیت {title}</span>
      <select value={v} disabled={busy} dir="ltr" onChange={e => pick(e.target.value as Status)}>{COLUMNS.map(s => <option key={s} value={s}>{STATUS[s]}</option>)}</select>
      <Glyph name="down" size={14} />{bad && <span className="msg msg-bad" role="alert">ثبت نشد</span>}
    </label>
  )
}
