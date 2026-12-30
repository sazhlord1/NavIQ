import { COLORS, ICON_BODIES } from '@/lib/art'

/** آیکون‌ها: بدنه‌ی رنگی از همان خانواده‌ی مسکات‌ها + نقش مشکی روی بوم ۲۴×۲۴. وقتی گزینه انتخاب شود پا درمی‌آورند. */
const eyes = (y = 12) => `<ellipse class="w" cx="9" cy="${y}" rx="2" ry="3"/><ellipse class="w" cx="15" cy="${y}" rx="2" ry="3"/>`
const pie = (p: string) => `<circle cx="12" cy="12" r="8.500"/>${p && `<path class="f" d="${p}"/>`}`
const age = (h: number) => `<circle class="f" cx="12" cy="${19 - h}" r="${2 + h / 8}"/><path class="f" d="M${12 - 2.5 - h / 5} 20a${2.5 + h / 5} ${h / 1.9} 0 0 1 ${5 + h / 2.5} 0Z"/>`
const cells = (k: number) => Array.from({ length: 9 }, (_, i) => `<rect class="${i < k ? 'f' : ''}" x="${4 + (i % 3) * 6}" y="${4 + Math.floor(i / 3) * 6}" width="4" height="4" rx="1.200" stroke-width="1.400"/>`).join('')

const GLYPHS: Record<string, string> = {
  film: '<circle cx="12" cy="12" r="8.500"/><circle class="f" cx="12" cy="7.500" r="1.700"/><circle class="f" cx="8" cy="14.300" r="1.700"/><circle class="f" cx="16" cy="14.300" r="1.700"/>',
  clapper: '<path class="f" d="M4 10h16v9H4z"/><path d="M4.500 8.500 19 4.500"/>' + eyes(14.5),
  stack: '<path d="M7 4.500h10M5.500 8h13"/><rect class="f" x="4" y="11" width="16" height="9" rx="2"/>',
  tv: '<path d="m9 3 3 4 3-4"/><rect class="f" x="3.500" y="7" width="17" height="12" rx="3"/>' + eyes(13),
  talk: '<path class="f" d="M4 4h11v8H9l-3 3v-3H4z"/><path d="M18 9h2v8h-2v3l-3-3h-4"/>',
  trophy: '<path class="f" d="M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M7 5H4c0 3 1 4.500 3.500 5M17 5h3c0 3-1 4.500-3.500 5M12 14v4M8 20h8"/>',
  play: '<path class="f" d="M7 4.800v14.400c0 .8.900 1.300 1.600.900l11-7.200c.6-.400.6-1.300 0-1.700l-11-7.300c-.7-.400-1.600.1-1.600.9z"/>',
  mic: '<rect class="f" x="8.500" y="3" width="7" height="11" rx="3.500"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>',
  note: '<path d="M9 17V5l10-2v12"/><circle class="f" cx="6.500" cy="17" r="2.700"/><circle class="f" cx="16.500" cy="15" r="2.700"/>',
  dots: '<circle class="f" cx="5.500" cy="12" r="2.200"/><circle class="f" cx="12" cy="12" r="2.200"/><circle class="f" cx="18.500" cy="12" r="2.200"/>',
  bolt: '<path class="f" d="M13.500 2 5 13.500h5.500L9.500 22 19 10h-6z"/>',
  cap: '<path class="f" d="m12 4 10 5-10 5L2 9z"/><path d="M6 12v4.500c3.500 2.500 8.500 2.500 12 0V12"/>',
  camera: '<rect class="f" x="3" y="7" width="12" height="11" rx="2.500"/><path class="f" d="m16 11 5-3v9l-5-3z"/>',
  search: '<circle cx="10.500" cy="10.500" r="6"/><path d="m15 15 5 5"/>',
  crown: '<path class="f" d="m3 7 4.500 4L12 4l4.500 7L21 7l-2 12H5z"/>',
  share: '<path d="m7 12 9-6M7 12l9 6"/><circle class="f" cx="6" cy="12" r="2.800"/><circle class="f" cx="17.500" cy="5.500" r="2.800"/><circle class="f" cx="17.500" cy="18.500" r="2.800"/>',
  rocket: '<path class="f" d="M12 2c4 3 5 7 4.500 13h-9C7 9 8 5 12 2z"/><path d="M7 12 4 17M17 12l3 5M12 18v3.500"/><circle class="w" cx="12" cy="9" r="2"/>',
  doc: '<path class="f" d="M5 3h9l5 5v13H5z"/><path class="wl" d="M8.500 12h7M8.500 16h5"/>',
  people: '<circle class="f" cx="12" cy="7" r="3.500"/><path class="f" d="M5.500 20a6.500 7.500 0 0 1 13 0z"/><path d="M4.500 9.500v.1M19.500 9.500v.1" stroke-width="4"/>',
  person: '<circle class="f" cx="12" cy="7" r="4"/><path class="f" d="M4.500 21a7.500 8 0 0 1 15 0z"/>',
  smile: '<path d="M8 8v2M16 8v2" stroke-width="3"/><path class="f" d="M5 13h14a7 7 0 0 1-14 0z"/>',
  drop: '<path class="f" d="M12 3c4 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2-6 6-11z"/>',
  eye: '<path d="M2.500 12c5-8 14-8 19 0-5 8-14 8-19 0z"/><circle class="f" cx="12" cy="12" r="3.300"/>',
  ball: '<circle cx="12" cy="12" r="8.500"/><path class="f" d="m12 8 4 3-1.500 4.500h-5L8 11z"/>',
  flask: '<path d="M9 3h6M10 3v6L4.500 19c-.5 1 .2 2 1.500 2h12c1.300 0 2-1 1.500-2L14 9V3"/><path class="f" d="M8 14.500h8l2.500 5h-13z"/>',
  cup: '<path class="f" d="M4 9h13v6a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5z"/><path d="M17 10h1.500a2.500 2.500 0 0 1 0 5.500H17M8 5.500V4M13 5.500V4"/>',
  party: '<path class="f" d="M4 21 9 8l7 7z"/><path d="M14 8c0-2 1-4 3-4M17 11c2-1 3-1 4 0M19 7h.1M12 4h.1"/>',
  one: '<rect class="f" x="5" y="5" width="14" height="14" rx="3.500"/>' + eyes(),
  pie0: pie(''), pie1: pie('M12 12V5.500A6.500 6.500 0 0 1 18.500 12Z'), pie2: pie('M12 5.500a6.500 6.500 0 0 1 0 13Z'), pie3: pie('M12 5.500A6.500 6.500 0 1 1 5.500 12H12Z'), pie4: pie('M12 5.500a6.500 6.500 0 1 1-.01 0Z'),
  grid1: cells(3), grid2: cells(6), grid3: cells(9),
  question: '<path d="M8 8.500a4 4 0 1 1 5.500 3.700c-1 .5-1.500 1.200-1.500 2.300"/><path d="M12 19v.1" stroke-width="3.400"/>',
  bulb: '<path class="f" d="M12 3a6.500 6.500 0 0 1 4 11.500V17H8v-2.500A6.500 6.500 0 0 1 12 3z"/><path d="M9.500 20.500h5"/>' + eyes(9.5),
  pencil: '<path class="f" d="m4 20 1.500-5L16 4.500 19.500 8 9 18.500z"/>',
  clipboard: '<rect class="f" x="5" y="5" width="14" height="16" rx="2.500"/><path d="M9 4h6" stroke-width="3.500"/><path class="wl" d="m9 13 2 2 4-4"/>',
  flag: '<path d="M6 21V4"/><path class="f" d="M6 4.500h13l-3 4 3 4.500H6z"/>',
  scissors: '<circle cx="6.500" cy="17.500" r="2.800"/><circle cx="17.500" cy="17.500" r="2.800"/><path d="M8.500 15.500 17 3M15.500 15.500 7 3"/>',
  broadcast: '<circle class="f" cx="12" cy="12" r="2.800"/><path d="M7.500 16.500a6.500 6.500 0 0 1 0-9M16.500 7.500a6.500 6.500 0 0 1 0 9M4.500 19a10 10 0 0 1 0-14M19.500 5a10 10 0 0 1 0 14"/>',
  link: '<path d="M10 14a4 4 0 0 0 6 .5l2.500-2.500a4 4 0 0 0-5.700-5.700L11.500 7.500M14 10a4 4 0 0 0-6-.5L5.500 12a4 4 0 0 0 5.700 5.700l1.300-1.200"/>',
  cross: '<path d="m6.500 6.500 11 11M17.500 6.500l-11 11" stroke-width="3.200"/>',
  check: '<path d="m5 12.500 5 5 9-11" stroke-width="3.200"/>',
  minus: '<path d="M6 12h12" stroke-width="3.400"/>', plus: '<path d="M12 5v14M5 12h14" stroke-width="3.400"/>',
  flame: '<path class="f" d="M12 2c1 4 6 6 6 12a6 6 0 0 1-12 0c0-3 1.500-4.500 2.500-6 .5 1.500 1.200 2 2 2C11 7 10.500 5 12 2z"/>',
  star: '<path class="f" d="m12 2.500 2.900 6 6.600.900-4.800 4.600 1.200 6.500L12 17.300l-5.900 3.200 1.200-6.500L2.500 9.400l6.600-.9z"/>',
  exclaim: '<path d="M12 5v8" stroke-width="4"/><path d="M12 18.500v.1" stroke-width="4"/>',
  balloon: '<path class="f" d="M12 2.500a6 6.500 0 0 1 0 13.500 6 6.500 0 0 1 0-13.500z"/><path d="M12 16c-2 2 2 3 0 6"/>' + eyes(9),
  briefcase: '<path d="M9 7V4.500h6V7"/><rect class="f" x="3.500" y="7" width="17" height="12.500" rx="2.500"/><path class="wl" d="M4 12.500h16"/>',
  age1: age(8), age2: age(11), age3: age(13.5), age4: '<circle class="f" cx="10" cy="6" r="3.600"/><path class="f" d="M4 20.500a6 8 0 0 1 12 0z"/><path d="M19.500 21v-8a2 2 0 0 0-3.500-1"/>',
  pin: '<path class="f" d="M12 2.500a7 7 0 0 1 7 7c0 5-7 12-7 12s-7-7-7-12a7 7 0 0 1 7-7z"/>' + eyes(9.5),
  plane: '<path class="f" d="M21 3 3 10.500l6 2.500 2 7 3-4.500 4 2.500z"/>',
  globe: '<circle cx="12" cy="12" r="8.500"/><path d="M3.500 12h17M12 3.500c-5 5-5 12 0 17M12 3.500c5 5 5 12 0 17"/>',
  bell: '<path d="M6 16V11a6 6 0 0 1 12 0v5l1.500 2h-15zM10 20.500h4"/>', team: '<circle cx="12" cy="7.500" r="3.500"/><path d="M5 20c0-8 14-8 14 0"/><path d="m17 4 1 1 2-2"/>', assign: '<circle cx="9" cy="8" r="3.500"/><path d="M2.500 20c0-8 13-8 13 0M18 8v6M15 11h6"/>',
  home: '<path class="f" d="m12 3 9 8h-2v9H5v-9H3z"/>' + eyes(14),
  ticket: '<path class="f" d="M3 7h18v3.500a2 2 0 0 0 0 3.500v3.500H3V14a2 2 0 0 0 0-3.500z"/><path class="wl" d="M14 9v1M14 12.500v1M14 16v.5"/>',
  heart: '<path class="f" d="M12 20.500S3 15 3 9a4.500 4.500 0 0 1 9-1 4.500 4.500 0 0 1 9 1c0 6-9 11.500-9 11.500z"/>' + eyes(10.5),
  browser: '<rect class="f" x="3" y="4.500" width="18" height="15" rx="3"/><path class="wl" d="M3.500 9.500h17"/>',
  megaphone: '<path class="f" d="M3 9.500h4L18 4v15L7 14.500H3z"/><path d="m7.500 15 1.500 5.500M21 9.500v4"/>',
  hand: '<path class="f" d="M8 12V5a1.700 1.700 0 0 1 3.400 0v5l6 1.300c1.500.400 2 1.500 1.700 3L18 21h-8l-5-7c-.7-1.200.8-2.500 2-1.500z"/>',
  box: '<path class="f" d="m12 2.500 9 4.500v10l-9 4.500L3 17V7z"/><path class="wl" d="m4 7.500 8 4 8-4M12 11.500v9"/>',
  tag: '<path class="f" d="M3 4h9l9 9-8 8-10-9z"/><circle class="w" cx="7.500" cy="8" r="1.700"/>',
  target: '<circle cx="12" cy="12" r="8.500"/><circle class="f" cx="12" cy="12" r="3.500"/>',
  approx: '<path d="M4 9.500c3-4 5 0 8 0s5-3 8 0M4 16c3-4 5 0 8 0s5-3 8 0" stroke-width="2.800"/>',
  hourglass: '<path class="f" d="M6.500 4h11c0 5-3.500 6-3.500 8s3.500 3 3.500 8h-11c0-5 3.500-6 3.500-8s-3.500-3-3.500-8z"/><path d="M5 3.500h14M5 20.500h14"/>',
  coin: '<circle class="f" cx="12" cy="12" r="8.500"/><path class="wl" d="M12 7.500v9M9 10h4.500a1.800 1.800 0 0 1 0 3.700H9"/>',
  wrench: '<path class="f" d="M20 7.500a5 5 0 0 1-7 5.500l-6.500 7L3.500 17l7-6.500A5 5 0 0 1 16 3.500l-3 3L14.500 9l2.500 1z"/>',
  palette: '<path class="f" d="M12 3a9 9 0 1 0 0 18c2 0 2-1.500 1.500-2.500-.7-1.500.5-3 2-3H18a3 3 0 0 0 3-3c0-5.500-4-9.500-9-9.500z"/><circle class="w" cx="8" cy="9" r="1.500"/><circle class="w" cx="13" cy="7" r="1.500"/><circle class="w" cx="7" cy="14" r="1.500"/>',
  image: '<rect class="f" x="3" y="4.500" width="18" height="15" rx="3"/><path class="wl" d="m5 17 4.500-5 3 3 2.500-2.500 4 4.500"/><circle class="w" cx="15.500" cy="9" r="1.500"/>',
  chart: '<path d="M6 20v-7M12 20V5M18 20v-10" stroke-width="4.200"/>',
  letterA: '<path d="M7 18.500 12 5.500l5 13M8.800 14.200h6.400"/>', letterB: '<path d="M8 5.500h4.500a3.200 3.200 0 0 1 0 6.400H8zM8 11.900h5a3.300 3.300 0 0 1 0 6.600H8z"/>',
  letterC: '<path d="M17 8.500a6.300 6.300 0 1 0 0 7"/>', letterD: '<path d="M8 5.500h3a6.500 6.500 0 0 1 0 13H8z"/>',
  folder: '<path class="f" d="M3 5h7l2 2.500h9V19H3z"/>' + eyes(13.5),
}
const PALETTE = ['sun', 'aqua', 'bubble', 'leaf', 'tangerine', 'grape', 'lime', 'cobalt', 'tomato', 'teal'] as const

export function OptionIcon({ name, i }: { name: string; i: number }) {
  return (
    <svg className="oicon" viewBox="-2 -2 52 60" aria-hidden="true">
      <g className="oicon-legs" fill="none" stroke="var(--limb)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M18 42v11h-4M30 42v11h4" /></g>
      <path d={ICON_BODIES[(i * 5 + 1) % 6]} fill={COLORS[PALETTE[i % PALETTE.length]]} />
      <g className="glyph" transform="translate(12 12)" dangerouslySetInnerHTML={{ __html: GLYPHS[name] ?? GLYPHS.dots }} />
    </svg>
  )
}

/** لوگوی پلتفرم‌ها از public/brands. برای عوض‌کردن هر کدام، فایل هم‌نامش را جایگزین کنید. */
const PNG = new Set(['filimo', 'filmnet', 'sheyda', 'namava', 'bazaar', 'myket'])
// eslint-disable-next-line @next/next/no-img-element
export const BrandIcon = ({ id }: { id: string }) => <img className="brand" src={`/brands/${id}.${PNG.has(id) ? 'png' : 'svg'}`} alt="" width={40} height={40} />

/** نشانه‌ی ساده‌ی تک‌رنگ برای دکمه‌ها */
export function Glyph({ name, size = 20 }: { name: string; size?: number }) {
  return <svg className="glyph" viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" dangerouslySetInnerHTML={{ __html: EXTRA[name] ?? GLYPHS[name] ?? '' }} />
}
const EXTRA: Record<string, string> = {
  next: '<path d="m14.500 5-7 7 7 7"/>', prev: '<path d="m9.500 5 7 7-7 7"/>', down: '<path d="m5 9 7 7 7-7"/>',
  download: '<path d="M12 4v11M7 11l5 5 5-5M5 20h14"/>', exit: '<path d="M10 4H5v16h5M20 12H9M13 8l-4 4 4 4"/>',
  trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>', swap: '<path d="M4 9h15l-4-4M20 15H5l4 4"/>', copy: '<rect x="8" y="8" width="12" height="12" rx="2.500"/><path d="M16 8V4H4v12h4"/>',
  home: '<path d="m4 11 8-7 8 7v9h-5v-6H9v6H4z"/>', list: '<path d="M11 6h9M11 12h9M11 18h9M4 6l1.500 1.500L8 5M4 12l1.500 1.500L8 11M4 18l1.500 1.500L8 17"/>', users: '<circle cx="9" cy="8" r="3.500"/><path d="M2.500 20c0-8 13-8 13 0M16 5a3.500 3.500 0 0 1 0 6.500M18 14.500c2.500.8 3.500 3 3.500 5.500"/>',
  history: '<path d="M4 12a8 8 0 1 0 2.500-5.800L4 8.500M4 4v4.500h4.500M12 8v4.500l3 2"/>', chat: '<path d="M4 5h16v11H10l-4 4v-4H4z"/>', panel: '<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M15 4v16"/>',
  send: '<path class="f" d="M3 11.500 21 3l-5 18-4.500-7z"/>',
}
