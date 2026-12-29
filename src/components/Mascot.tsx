import type { CSSProperties } from 'react'
import { COLORS, MASCOTS, type Fill } from '@/lib/art'
import type { SectionColor } from '@/lib/form'

export type Pose = 'idle' | 'wave' | 'cheer' | 'walk'

const FILL: Record<Fill, string> = {
  body: 'var(--m)', shade: 'color-mix(in srgb, var(--m) 80%, #000)', light: 'color-mix(in srgb, var(--m) 30%, var(--deep))', ink: 'var(--limb)', white: 'var(--limb)',
}

export function Mascot({ id, color, size = 200, pose = 'idle', still, className = '', delay = 0 }: {
  id: string; color: SectionColor; size?: number | string; pose?: Pose; still?: boolean; className?: string; delay?: number
}) {
  const m = MASCOTS[id]
  const [[lx, ly], [rx, ry]] = m.arms
  const down = (x: number, y: number, s: 1 | -1) => `M${x} ${y}Q${x + 22 * s} ${y + 4} ${x + 19 * s} ${y + 32}`
  const up = (x: number, y: number, s: 1 | -1) => `M${x} ${y}Q${x + 26 * s} ${y} ${x + 24 * s} ${y - 36}`
  const leftUp = pose === 'cheer', rightUp = pose === 'cheer' || pose === 'wave'
  return (
    <svg className={`mascot mascot-${pose} ${still ? 'mascot-still' : ''} ${className}`} viewBox="0 0 200 200" width={size} height={size} aria-hidden="true"
      style={{ '--m': COLORS[color], '--delay': `${delay}s` } as CSSProperties}>
      <ellipse className="m-shadow" cx="100" cy="189" rx="46" ry="5" />
      <g className="m-legs" fill="none" stroke="var(--limb)" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round">
        <path className="m-leg-l" d={`M84 ${m.hip - 4}V183H70`} />
        <path className="m-leg-r" d={`M116 ${m.hip - 4}V183H130`} />
      </g>
      <g className="m-bob">
        <g fill="none" stroke="var(--limb)" strokeWidth="9" strokeLinecap="round">
          <path className={leftUp ? 'm-arm-up' : ''} style={{ transformOrigin: `${lx}px ${ly}px` }} d={leftUp ? up(lx, ly, -1) : down(lx, ly, -1)} />
          <path className={rightUp ? 'm-arm-up' : ''} style={{ transformOrigin: `${rx}px ${ry}px` }} d={rightUp ? up(rx, ry, 1) : down(rx, ry, 1)} />
        </g>
        {m.parts.map((p, i) => <path key={i} className={p.flap ? 'm-flap' : undefined} d={p.d} fill={p.flap && p.fill === 'white' ? 'var(--black)' : FILL[p.fill]} />)}
        {m.eyes.map((e, i) => (
          <g key={i} transform={`translate(${e.x} ${e.y}) scale(${e.s})`}>
            <g className="m-blink">
              <ellipse cx="-13" rx="11" ry="16" fill="#fff" /><ellipse cx="13" rx="11" ry="16" fill="#fff" />
              <g className="m-pupils"><ellipse cx="-13" rx="6" ry="9.5" fill="var(--black)" /><ellipse cx="13" rx="6" ry="9.5" fill="var(--black)" /></g>
            </g>
          </g>
        ))}
      </g>
    </svg>
  )
}

/** مهره‌ی نوار مراحل: چشم‌بسته یعنی مانده، چشم‌باز یعنی کامل. */
export function Bead({ id, color, state }: { id: string; color: SectionColor; state: 'todo' | 'now' | 'done' }) {
  const on = state !== 'todo'
  return (
    <svg className={`bead bead-${state}`} viewBox="0 0 200 200" aria-hidden="true" style={{ '--m': COLORS[color] } as CSSProperties}>
      <path d={MASCOTS[id].bead} fill={on ? 'var(--m)' : 'var(--line)'} />
      {on
        ? <g className="m-blink"><ellipse cx="78" cy="100" rx="17" ry="25" fill="#fff" /><ellipse cx="122" cy="100" rx="17" ry="25" fill="#fff" /><g className="m-pupils"><ellipse cx="78" cy="100" rx="10" ry="15" fill="var(--black)" /><ellipse cx="122" cy="100" rx="10" ry="15" fill="var(--black)" /></g></g>
        : <g fill="none" stroke="var(--dash)" strokeWidth="10" strokeLinecap="round"><path d="M62 100Q78 114 94 100M106 100Q122 114 138 100" /></g>}
    </svg>
  )
}
