/**
 * شکل مسکات‌های NavIQ. فقط داده است تا هم در صفحه (components/Mascot.tsx) و هم در PDF یک شکل کشیده شود.
 * بوم هر مسکات ۲۰۰×۲۰۰ است.
 */
import type { SectionColor } from './form'

export const COLORS: Record<SectionColor | 'ink', string> = {
  tomato: '#FF5A45', tangerine: '#FF9330', sun: '#FFC928', lime: '#C2E02E', leaf: '#2FC274', teal: '#1FBBAA',
  aqua: '#35CBE3', cobalt: '#4C82FF', grape: '#A565FF', bubble: '#FF7DB0', ink: '#141414',
}

type P = [number, number]
const n = (x: number) => +x.toFixed(1)
const rr = (x: number, y: number, w: number, h: number, r: number) =>
  `M${x + r} ${y}H${x + w - r}Q${x + w} ${y} ${x + w} ${y + r}V${y + h - r}Q${x + w} ${y + h} ${x + w - r} ${y + h}H${x + r}Q${x} ${y + h} ${x} ${y + h - r}V${y + r}Q${x} ${y} ${x + r} ${y}Z`
const circ = (cx: number, cy: number, r: number) => `M${cx - r} ${cy}A${r} ${r} 0 1 1 ${cx + r} ${cy}A${r} ${r} 0 1 1 ${cx - r} ${cy}Z`
/** چندضلعی با گوشه‌ی نرم */
function poly(pts: P[], r: number) {
  const at = (a: P, b: P): P => { const d = Math.hypot(b[0] - a[0], b[1] - a[1]), t = Math.min(r, d / 2) / d; return [n(a[0] + (b[0] - a[0]) * t), n(a[1] + (b[1] - a[1]) * t)] }
  return pts.map((p, i) => {
    const s = at(p, pts[(i + pts.length - 1) % pts.length]), e = at(p, pts[(i + 1) % pts.length])
    return `${i ? 'L' : 'M'}${s[0]} ${s[1]}Q${p[0]} ${p[1]} ${e[0]} ${e[1]}`
  }).join('') + 'Z'
}
const star = (cx: number, cy: number, k: number, R: number, r: number, soft: number) =>
  poly(Array.from({ length: k * 2 }, (_, i): P => { const a = -Math.PI / 2 + i * Math.PI / k, q = i % 2 ? r : R; return [cx + q * Math.cos(a), cy + q * Math.sin(a)] }), soft)

export type Fill = 'body' | 'shade' | 'light' | 'ink' | 'white'
export type Part = { d: string; fill: Fill; flap?: boolean }
export type Mascot = {
  parts: Part[]
  /** مرکز هر جفت چشم و بزرگی‌اش */
  eyes: { x: number; y: number; s: number }[]
  /** شانه‌ی چپ، شانه‌ی راست، پایین تنه */
  arms: [P, P]
  hip: number
  /** شکل ساده برای نوار مراحل */
  bead: string
}

const body = (d: string): Part => ({ d, fill: 'body' })
const PLUS: P[] = [[76, 34], [124, 34], [124, 70], [160, 70], [160, 116], [124, 116], [124, 152], [76, 152], [76, 116], [40, 116], [40, 70], [76, 70]]
const SHIELD = 'M94 30Q100 25 106 30C120 41 136 45 148 46Q155 47 155 54V92C155 124 130 144 104 153Q100 155 96 153C70 144 45 124 45 92V54Q45 47 52 46C64 45 80 41 94 30Z'
const PUZZLE = 'M70 56H84A18 18 0 1 1 116 56H130Q148 56 148 74V88A16 16 0 1 1 148 116V134Q148 152 130 152H70Q52 152 52 134V116A16 16 0 1 0 52 88V74Q52 56 70 56Z'
const GLASS = 'M64 44H136C136 80 110 84 110 92C110 100 136 104 136 140H64C64 104 90 100 90 92C90 84 64 80 64 44Z'

export const MASCOTS: Record<string, Mascot> = {
  // کلاکت
  project: {
    parts: [
      body(rr(44, 72, 112, 82, 14)),
      { d: poly([[42, 48], [150, 26], [155, 48], [47, 70]], 7), fill: 'ink', flap: true },
      ...[62, 92, 122].map((x): Part => ({ d: `M${x} ${n(66.6 - (x - 47) * .204)}l14 -2.9l6 -19.8l-14 2.9Z`, fill: 'white', flap: true })),
    ],
    eyes: [{ x: 100, y: 108, s: 1 }], arms: [[46, 112], [154, 112]], hip: 150, bead: rr(30, 40, 140, 120, 26),
  },
  // ساعت شنی
  timeline: {
    parts: [body(GLASS), { d: 'M76 130C78 112 92 108 100 108C108 108 122 112 124 130Z', fill: 'shade' }, { d: rr(54, 28, 92, 20, 10), fill: 'ink' }, { d: rr(54, 136, 92, 20, 10), fill: 'ink' }],
    eyes: [{ x: 100, y: 64, s: .8 }], arms: [[74, 74], [126, 74]], hip: 152, bead: 'M40 30H160C160 80 124 84 124 100C124 116 160 120 160 170H40C40 120 76 116 76 100C76 84 40 80 40 30Z',
  },
  // ستاره‌ی جرقه
  edge: { parts: [body(star(100, 92, 8, 68, 46, 13))], eyes: [{ x: 100, y: 92, s: 1.05 }], arms: [[50, 104], [150, 104]], hip: 142, bead: star(100, 100, 8, 88, 58, 16) },
  // سه‌تایی
  audience: {
    parts: [{ d: circ(56, 106, 32), fill: 'shade' }, { d: circ(144, 106, 32), fill: 'shade' }, { d: rr(56, 100, 88, 52, 20), fill: 'shade' }, body(circ(100, 90, 46)), body(rr(66, 90, 68, 62, 22))],
    eyes: [{ x: 45, y: 100, s: .5 }, { x: 155, y: 100, s: .5 }, { x: 100, y: 88, s: 1 }], arms: [[30, 118], [170, 118]], hip: 148,
    bead: 'M100 24A40 40 0 0 1 138 76A42 42 0 0 1 134 160H66A42 42 0 0 1 62 76A40 40 0 0 1 100 24Z',
  },
  // تلویزیون
  platforms: {
    parts: [
      { d: 'M91 56L70 28L76 24L100 52L124 24L130 28L109 56Z', fill: 'ink' }, { d: circ(72, 25, 7), fill: 'ink' }, { d: circ(128, 25, 7), fill: 'ink' },
      body(rr(38, 50, 124, 100, 24)), { d: rr(50, 62, 100, 70, 16), fill: 'light' }, { d: circ(126, 141, 4), fill: 'ink' }, { d: circ(140, 141, 4), fill: 'ink' },
    ],
    eyes: [{ x: 100, y: 96, s: 1 }], arms: [[40, 112], [160, 112]], hip: 146, bead: rr(26, 38, 148, 124, 38),
  },
  // مدال
  crew: {
    parts: [{ d: poly([[52, 20], [84, 20], [112, 66], [84, 76]], 6), fill: 'ink' }, { d: poly([[116, 20], [148, 20], [116, 76], [88, 66]], 6), fill: 'shade' }, body(star(100, 100, 12, 56, 47, 12)), { d: circ(100, 100, 37), fill: 'light' }],
    eyes: [{ x: 100, y: 100, s: .95 }], arms: [[50, 112], [150, 112]], hip: 146, bead: star(100, 100, 12, 86, 70, 18),
  },
  // قطعه‌ی پازل
  sponsorship: { parts: [body(PUZZLE)], eyes: [{ x: 101, y: 94, s: 1 }], arms: [[56, 132], [146, 132]], hip: 148, bead: 'M50 50H78A24 24 0 1 1 122 50H150V88A22 22 0 1 1 150 128V170H50V128A22 22 0 1 0 50 88Z' },
  // سکه
  finance: { parts: [{ d: circ(100, 92, 60), fill: 'shade' }, body(circ(100, 92, 49)), { d: 'M66 66A44 44 0 0 1 84 52L88 58A37 37 0 0 0 72 71Z', fill: 'white' }], eyes: [{ x: 100, y: 94, s: 1.05 }], arms: [[42, 106], [158, 106]], hip: 148, bead: circ(100, 100, 74) },
  // سپر
  rights: { parts: [body(SHIELD), { d: 'M100 27Q103 27.500 106 30C120 41 136 45 148 46Q155 47 155 54V92C155 124 130 144 104 153Q102 154 100 154Z', fill: 'shade' }], eyes: [{ x: 100, y: 86, s: 1.05 }], arms: [[48, 104], [152, 104]], hip: 146, bead: 'M100 20C122 38 146 40 168 40V94C168 138 136 164 100 180C64 164 32 138 32 94V40C54 40 78 38 100 20Z' },
  // ساعت زنگی
  deadline: {
    parts: [{ d: rr(94, 20, 12, 22, 5), fill: 'ink' }, { d: 'M42 58A24 24 0 0 1 80 34Z', fill: 'ink' }, { d: 'M158 58A24 24 0 0 0 120 34Z', fill: 'ink' }, body(circ(100, 94, 58)), { d: circ(100, 94, 45), fill: 'light' },
      ...([[100, 55], [100, 133], [61, 94], [139, 94]] as P[]).map(([x, y]): Part => ({ d: circ(x, y, 3.4), fill: 'ink' }))],
    eyes: [{ x: 100, y: 92, s: .95 }], arms: [[44, 112], [156, 112]], hip: 148, bead: 'M58 44A30 30 0 0 0 30 72A78 78 0 1 0 170 72A30 30 0 0 0 142 44A78 78 0 0 0 58 44Z',
  },
  // حباب گفت‌وگو
  contact: { parts: [body(rr(38, 36, 124, 96, 34)), body(poly([[60, 116], [52, 156], [104, 126]], 7))], eyes: [{ x: 100, y: 82, s: 1.05 }], arms: [[42, 98], [158, 98]], hip: 128, bead: 'M66 30H134Q172 30 172 68V96Q172 134 134 134H104L58 174V134Q28 128 28 96V68Q28 30 66 30Z' },
  // پوشه
  files: {
    parts: [{ d: poly([[42, 42], [88, 42], [100, 58], [158, 58], [158, 150], [42, 150]], 12), fill: 'shade' }, { d: rr(56, 34, 84, 70, 8), fill: 'white' }, { d: rr(68, 46, 44, 5, 2.5), fill: 'shade' }, { d: rr(68, 57, 60, 5, 2.5), fill: 'shade' }, body(rr(38, 72, 124, 82, 16))],
    eyes: [{ x: 100, y: 108, s: 1 }], arms: [[40, 116], [160, 116]], hip: 150, bead: 'M30 60Q30 40 50 40H82L100 60H152Q170 60 170 78V144Q170 162 152 162H48Q30 162 30 144Z',
  },
  // به‌علاوه
  extra: { parts: [body(poly(PLUS, 18))], eyes: [{ x: 100, y: 88, s: 1.05 }], arms: [[42, 98], [158, 98]], hip: 148, bead: poly([[70, 24], [130, 24], [130, 70], [176, 70], [176, 130], [130, 130], [130, 176], [70, 176], [70, 130], [24, 130], [24, 70], [70, 70]], 22) },
}

/** شش بدنه‌ی کوچک برای آیکون گزینه‌ها، روی بوم ۴۸×۴۸ */
export const ICON_BODIES = [
  star(24, 24, 8, 23, 17, 6), rr(3, 3, 42, 42, 13), circ(24, 24, 22), poly([[24, 0], [48, 24], [24, 48], [0, 24]], 11),
  star(24, 24, 5, 24, 19, 12), poly([[15, 2], [33, 2], [33, 15], [46, 15], [46, 33], [33, 33], [33, 46], [15, 46], [15, 33], [2, 33], [2, 15], [15, 15]], 7),
]

/** لوگو روی بوم ۴۵۰×۲۳۲: بدنه، بریدگی دم Q، حرف I، حلقه و نقطه‌ی Q */
export const LOGO = {
  outer: 'M326.36 33.80C363.70 33.80 406.41 65.70 406.41 116.89C406.41 163.52 366.88 198.20 327.48 198.20L123.89 198.20C74.61 198.20 43.55 156.89 43.55 117.22C43.55 71.08 80.63 33.80 123.36 33.80L326.36 33.80Z',
  notch: 'M325.0 116.3L373.6 136.7C371.5 141.6 372.5 147.2 376.1 151.1L379.6 154.9C385.0 160.8 394.7 159.5 398.2 152.3L425.3 181.7L382.1 222.1L355.1 192.6C362.4 189.6 364.5 180.3 359.1 174.4L355.3 170.2C351.7 166.3 346.2 164.8 341.1 166.5Z',
  i: { x: 229.4, y0: 77.8, y1: 154.8, w: 28.4 }, q: { x: 325, y: 116.3, r: 52.7 }, dot: { x: 325.5, y: 116, r: 23.7 },
}
