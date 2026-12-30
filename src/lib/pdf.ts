import 'server-only'
import path from 'node:path'
import PDFDocument from 'pdfkit'
import bidiFactory from 'bidi-js'
import { answerText, FILE_CATEGORIES, isVisible, labelOf, linksKey, QUESTIONS, safeUrl, type FileCategory, type SectionColor } from './form'
import { fa, faDate, faDay, faSize } from './fa'
import { COLORS, LOGO, MASCOTS } from './art'
import type { Brief } from './export'

/** ترتیب بخش‌های بریف برای طراح. تست کنترل می‌کند هیچ سؤالی جا نمانده باشد. */
export const PDF_SECTIONS: { title: string; mascot: string; color: SectionColor; ids: string[] }[] = [
  { title: 'میزان اهمیت پروژه', mascot: 'edge', color: 'grape', ids: ['z_priority', 'z_priority_note'] },
  { title: 'معرفی و مشخصات اصلی پروژه', mascot: 'project', color: 'tomato', ids: ['q01_name', 'q02_content_type', 'q03_yt_category', 'q04_yt_rights', 'q04_note', 'q06_intro'] },
  { title: 'ساختار، ژانر و وضعیت اجرایی', mascot: 'finance', color: 'tangerine', ids: ['q05_genre', 'q07_structure', 'q08_duration', 'q09_episodes', 'q10_stage'] },
  { title: 'زمان‌بندی و مهلت پروپوزال', mascot: 'deadline', color: 'cobalt', ids: ['q_deadline', 'q11_dates', 'q12_dependency'] },
  { title: 'مزیت رقابتی و ظرفیت جلب توجه', mascot: 'edge', color: 'lime', ids: ['q13_edge', 'q14_viral'] },
  { title: 'مخاطبان هدف و بازار جغرافیایی', mascot: 'audience', color: 'bubble', ids: ['q15_audience', 'q15_note', 'q16_age', 'q17_market'] },
  { title: 'پلتفرم‌های انتشار', mascot: 'platforms', color: 'aqua', ids: ['q18_platforms', 'q18_vod', 'q18_social', 'q18_podcast', 'q18_tv', 'q18_site', 'q19_main_platform', 'q20_more', 'q20_note', 'p_channel_name', 'p_channel_link', 'p_channel_owner', 'p_stats', 'p_similar', 'p_repost'] },
  { title: 'عوامل اصلی و آثار شاخص', mascot: 'crew', color: 'grape', ids: ['q21_director', 'c_works', 'c_people', 'c_success'] },
  { title: 'همکاری خلاقانه و فرصت‌های اسپانسری', mascot: 'sponsorship', color: 'leaf', ids: ['q22_creative', 'q23_notes', 's_limits', 's_campaign'] },
  { title: 'اطلاعات مالی و تأمین سرمایه', mascot: 'finance', color: 'sun', ids: ['m_need_status', 'm_need', 'm_packages', 'm_funding', 'm_funded', 'm_multi', 'm_support', 'm_support_note'] },
  { title: 'حقوق، مجوزها و محدودیت‌ها', mascot: 'rights', color: 'teal', ids: ['r_ownership', 'r_permits', 'r_limits'] },
  { title: 'توضیحات تکمیلی', mascot: 'extra', color: 'grape', ids: ['x_notes', 'x_link', 'x_tips'] },
  { title: 'اطلاعات تماس', mascot: 'contact', color: 'bubble', ids: ['q24_contact_name', 'q25_contact_role', 'q26_phone', 'q27_email', 'k_alt'] },
]

const bidi = bidiFactory()
const FONT = (w: string) => path.join(process.cwd(), 'src', 'fonts', `Vazirmatn-${w}.ttf`)
const BRAND = '#A855C7', INK = COLORS.ink, MUTE = '#6B6B70', LINE = '#E6E6E8'
const PAGE = { w: 595.28, h: 841.89, m: 52 }
const TOP = 86, BOTTOM = PAGE.h - 64, RIGHT = PAGE.w - PAGE.m, WIDTH = PAGE.w - PAGE.m * 2

/** رنگ را با سفید (یا سیاه) مخلوط می‌کند */
const mix = (hex: string, to: number, k: number) => '#' + [1, 3, 5].map(i => Math.round(parseInt(hex.slice(i, i + 2), 16) * (1 - k) + to * k).toString(16).padStart(2, '0')).join('')
const tint = (hex: string, k: number) => mix(hex, 255, k)

type Style = { font: 'r' | 'b' | 'k'; size: number; color?: string; link?: string; ltr?: boolean }
type Chunk = { text: string; w: number }

// حروف عربی/فارسی (بدون رقم و نشانه) به‌صورت یک تکه به فونت داده می‌شود تا درست به هم بچسبد
const LETTERS = /[\u0610-\u061a\u0620-\u065f\u066e-\u06d3\u06d5-\u06ef\u06fa-\u06ff\u0750-\u077f\u200c\u200d\ufb50-\ufdff\ufe70-\ufefc]+/
const PIECES = new RegExp(`${LETTERS.source}|[\\u0021-\\u024f]+|[\\s\\S]`, 'gu')

class Writer {
  doc = new PDFDocument({ size: 'A4', margin: 0, font: FONT('Regular'), bufferPages: true, autoFirstPage: false })
  y = TOP
  constructor() { this.doc.registerFont('r', FONT('Regular')); this.doc.registerFont('b', FONT('Bold')); this.doc.registerFont('k', FONT('Black')) }

  measure(t: string) { return t ? this.doc.widthOfString(t) : 0 }

  /** یک سطر را با الگوریتم bidi به تکه‌های چپ‌به‌راستِ آماده‌ی چاپ تبدیل می‌کند. */
  chunks(line: string, ltr = false): Chunk[] {
    const { levels } = bidi.getEmbeddingLevels(line, ltr ? 'ltr' : 'rtl')
    const runs: { text: string; level: number }[] = []
    for (let i = 0; i < line.length;) {
      let j = i + 1
      while (j < line.length && levels[j] === levels[i]) j++
      const odd = levels[i] % 2 === 1
      for (const p of line.slice(i, j).match(PIECES) ?? []) {
        // تکه‌ی لاتین در سطح راست‌به‌چپ فقط نشانه است: یکی‌یکی و با قرینه‌ی درست
        if (odd && !LETTERS.test(p)) for (const c of p) runs.push({ text: bidi.getMirroredCharacter(c) ?? c, level: levels[i] })
        else runs.push({ text: p, level: levels[i] })
      }
      i = j
    }
    for (let l = Math.max(0, ...runs.map(r => r.level)); l > 0; l--)
      for (let i = 0; i < runs.length; i++) if (runs[i].level >= l) {
        let j = i; while (j < runs.length && runs[j].level >= l) j++
        runs.splice(i, j - i, ...runs.slice(i, j).reverse()); i = j
      }
    return runs.map(r => ({ text: r.text, w: this.measure(r.text) }))
  }

  wrap(text: string, s: Style, width: number): string[] {
    this.doc.font(s.font).fontSize(s.size)
    const out: string[] = []
    for (const para of text.replace(/\r/g, '').replace(/\t/g, ' ').split('\n')) {
      let line = ''
      const width_ = (t: string) => this.chunks(t, s.ltr).reduce((a, c) => a + c.w, 0)
      for (let word of para.split(/ +/)) {
        if (line && width_(`${line} ${word}`) <= width) { line += ` ${word}`; continue }
        if (line) { out.push(line); line = '' }
        while (width_(word) > width) {
          let k = 1; const cs = [...word]
          while (k < cs.length && width_(cs.slice(0, k + 1).join('')) <= width) k++
          out.push(cs.slice(0, k).join('')); word = cs.slice(k).join('')
        }
        line = word
      }
      out.push(line)
    }
    return out
  }

  /** سطر را از لبه‌ی راست می‌نویسد و عرضش را برمی‌گرداند. */
  line(text: string, right: number, y: number, s: Style) {
    this.doc.font(s.font).fontSize(s.size).fillColor(s.color ?? INK)
    const cs = this.chunks(text, s.ltr), w = cs.reduce((a, c) => a + c.w, 0)
    let x = right - w
    for (const c of cs) { if (c.text !== ' ') this.doc.text(c.text, x, y, { lineBreak: false }); x += c.w }
    if (s.link) {
      this.doc.link(right - w, y, w, s.size * 1.5, s.link)
      this.doc.moveTo(right - w, y + s.size * 1.5).lineTo(right, y + s.size * 1.5).lineWidth(.6).strokeColor(s.color ?? INK).stroke()
    }
    return w
  }
  lh(s: Style) { return s.size * 1.75 }
  need(h: number) { if (this.y + h > BOTTOM) this.page() }
  page() { this.doc.addPage(); this.y = TOP }
  text(t: string, s: Style, right = RIGHT, width = WIDTH) {
    for (const l of this.wrap(t, s, width)) { this.need(this.lh(s)); this.line(l, right, this.y, s); this.y += this.lh(s) }
  }

  logo(x: number, y: number, width: number, color: string, hole: string) {
    const d = this.doc
    d.save().translate(x, y).scale(width / 364).translate(-43, -33)
    d.path(LOGO.outer).fill(color); d.path(LOGO.notch).fill(hole)
    d.moveTo(LOGO.i.x, LOGO.i.y0).lineTo(LOGO.i.x, LOGO.i.y1).lineWidth(LOGO.i.w).lineCap('round').strokeColor(hole).stroke()
    d.circle(LOGO.q.x, LOGO.q.y, LOGO.q.r).fill(hole); d.circle(LOGO.dot.x, LOGO.dot.y, LOGO.dot.r).fill(color)
    d.restore()
  }
  mascot(id: string, color: SectionColor, x: number, y: number, size: number) {
    const m = MASCOTS[id], d = this.doc, c = COLORS[color]
    const fills = { body: c, shade: mix(c, 0, .14), light: mix(c, 255, .72), ink: INK, white: '#FFFFFF' }
    d.save().translate(x, y).scale(size / 200)
    d.lineWidth(9).lineCap('round').lineJoin('round').strokeColor(INK)
    const [[lx, ly], [rx, ry]] = m.arms
    d.path(`M${lx} ${ly}Q${lx - 22} ${ly + 4} ${lx - 20} ${ly + 30}`).stroke()
    d.path(`M${rx} ${ry}Q${rx + 24} ${ry - 2} ${rx + 22} ${ry - 32}`).stroke()
    d.path(`M84 ${m.hip}V182H70M116 ${m.hip}V182H130`).stroke()
    for (const p of m.parts) d.path(p.d).fill(fills[p.fill])
    for (const e of m.eyes) for (const k of [-1, 1]) {
      const cx = e.x + k * 13 * e.s
      d.ellipse(cx, e.y, 11 * e.s, 16 * e.s).fill('#FFFFFF'); d.ellipse(cx + 1.5 * e.s, e.y + 2 * e.s, 6 * e.s, 9.5 * e.s).fill(INK)
    }
    d.restore()
  }
}

export async function toPdf(b: Brief): Promise<Buffer> {
  const w = new Writer(), d = w.doc
  const title = b.title || 'بدون نام'
  d.info.Title = `Project Brief & Sponsorship Proposal – ${title}`; d.info.Author = 'NavIQ'
  const done = new Promise<Buffer>((ok, no) => { const c: Buffer[] = []; d.on('data', x => c.push(x)); d.on('end', () => ok(Buffer.concat(c))); d.on('error', no) })
  const byId = new Map(QUESTIONS.map(q => [q.id, q]))
  const text = (id: string) => { const q = byId.get(id)!; return isVisible(q, b.answers) ? answerText(q, b.answers) : null }

  /* ---- جلد ---- */
  d.addPage()
  d.save().path('M0 0H595.28V356C520 420 430 372 330 404C210 442 90 420 0 372Z').fill(BRAND).restore()
  w.mascot('project', 'tomato', 300, 150, 230); w.mascot('edge', 'aqua', 176, 238, 140); w.mascot('contact', 'sun', 70, 214, 164)
  w.logo(RIGHT - 96, 44, 96, '#FFFFFF', BRAND)
  w.y = 470
  w.text(title, { font: 'k', size: 30 })
  w.y += 2
  w.text('بریف پروژه برای طراحی پروپوزال اسپانسری', { font: 'r', size: 13, color: MUTE })
  w.line('Project Brief & Sponsorship Proposal', RIGHT, w.y, { font: 'r', size: 11, color: MUTE, ltr: true })
  w.y += 44
  const facts: [string, string][] = [
    ['نوع محتوا', text('q02_content_type') ?? 'ثبت نشده'], ['مهلت تحویل پروپوزال', typeof b.answers.q_deadline === 'string' ? faDate(b.answers.q_deadline) : 'ثبت نشده'],
    ['کد پروژه', `${b.code}${b.version > 1 ? `، نسخه ${fa(b.version)}` : ''}`], ['تاریخ تهیه بریف', faDay(b.sentAt ?? b.createdAt)],
    ['ناشر', b.owner], ['تکمیل اطلاعات', `٪${fa(b.percent)}`],
    ...(text('z_priority') ? [['اهمیت پروژه', text('z_priority')!] as [string, string]] : []),
  ]
  for (let i = 0; i < facts.length; i += 2) {
    const y0 = w.y; let max = y0
    facts.slice(i, i + 2).forEach(([k, v], j) => {
      const right = RIGHT - j * (WIDTH / 2 + 8); w.y = y0
      w.line(k, right, w.y, { font: 'r', size: 9.5, color: MUTE }); w.y += 17
      for (const l of w.wrap(v, { font: 'b', size: 12.5 }, WIDTH / 2 - 16).slice(0, 3)) { w.line(l, right, w.y, { font: 'b', size: 12.5 }); w.y += 21 }
      max = Math.max(max, w.y)
    })
    w.y = max + 12
  }

  /* ---- بخش‌ها: هر کدام در کادری به رنگ کم‌رنگِ آیکون خودش ---- */
  const L: Style = { font: 'r', size: 9.5, color: '#5E5E64' }, V: Style = { font: 'r', size: 11.5 }, NONE: Style = { ...V, color: '#8A8A90' }
  const PAD = 18, INNER = WIDTH - PAD * 2, HEAD = 56, GAP = 16
  type Row = { text: string; s: Style; h: number; gap?: number; label?: boolean }
  const rowsOf = (t: string, s: Style, o: Partial<Row> = {}): Row[] => w.wrap(t, s, INNER).map(text => ({ text, s, h: w.lh(s), ...o }))
  const field = (label: string, value: string | null): Row[] => {
    const out = rowsOf(label, L, { label: true })
    if (!value) out.push(...rowsOf('ثبت نشده', NONE))
    else for (const part of value.split('\n')) {
      const url = /^(https?:\/\/|www\.)\S+$/i.test(part.trim()) || /^[\w-]+(\.[\w-]+)+\/\S*$/.test(part.trim()) ? safeUrl(part) : null
      out.push(...rowsOf(part, url ? { ...V, size: 10.5, color: '#1F55D6', link: url, ltr: true } : V))
    }
    out[out.length - 1].gap = 11
    return out
  }
  const box = (title: string, mascot: string, color: SectionColor, rows: Row[]) => {
    const tall = (r: Row[]) => r.reduce((n, x, k) => n + x.h + (k < r.length - 1 ? x.gap ?? 0 : 0), 0)
    const whole = HEAD + tall(rows) + PAD
    // بخش کوتاه نصفه نمی‌شود؛ بخش بلند از جایی می‌شکند که دست‌کم چند سطرش کنار عنوان بماند
    if (w.y + whole > BOTTOM && (whole <= BOTTOM - TOP ? w.y > TOP && (whole < 300 || w.y > PAGE.h * .55) : w.y > PAGE.h * .6)) w.page()
    let rest = rows, first = true
    do {
      const room = BOTTOM - w.y - HEAD - PAD
      let n = 0, h = 0
      while (n < rest.length && h + rest[n].h <= room) { h += rest[n].h + (rest[n].gap ?? 0); n++ }
      if (n < rest.length) while (n > 1 && rest[n - 1].label) n--
      if (!n) { if (w.y > TOP) { w.page(); continue } n = 1 }
      const part = rest.slice(0, n), y0 = w.y, H = HEAD + tall(part) + PAD
      d.roundedRect(PAGE.m, y0, WIDTH, H, 14).lineWidth(1).fillAndStroke(tint(COLORS[color], .87), tint(COLORS[color], .58))
      w.mascot(mascot, color, RIGHT - PAD - 38, y0 + 9, 42)
      w.line(first ? title : `${title} (ادامه)`, RIGHT - PAD - 50, y0 + 17, { font: 'k', size: 14 })
      w.y = y0 + HEAD
      part.forEach((x, k) => { w.line(x.text, RIGHT - PAD, w.y, x.s); w.y += x.h + (k < part.length - 1 ? x.gap ?? 0 : 0) })
      w.y = y0 + H + GAP
      rest = rest.slice(n); first = false
      if (rest.length) w.page()
    } while (rest.length)
  }
  w.page()
  for (const s of PDF_SECTIONS) {
    const rows = s.ids.map(id => byId.get(id)!).filter(q => isVisible(q, b.answers)).map(q => ({ label: labelOf(q, b.answers), value: answerText(q, b.answers), required: q.required }))
      .filter(r => r.value || r.required)
    if ((s.mascot === 'extra' || s.ids[0] === 'z_priority') && !rows.length) continue
    box(s.title, s.mascot, s.color, rows.length ? rows.flatMap(r => field(r.label, r.value)) : rowsOf('ثبت نشده', NONE))
  }

  /* ---- فایل‌ها ---- */
  const docs: Row[] = []
  for (const c of Object.keys(FILE_CATEGORIES) as FileCategory[]) {
    const files = b.files.filter(f => f.category === c), links = (b.answers[linksKey(c)] ?? []) as string[]
    if (!files.length && !links.length) continue
    docs.push(...rowsOf(FILE_CATEGORIES[c].title, { font: 'b', size: 11.5 }, { label: true }))
    for (const f of files) docs.push(...rowsOf(`${f.name} (${faSize(f.size)})`, { font: 'r', size: 10.5, color: '#1F55D6', link: f.url }))
    for (const l of links) docs.push(...rowsOf(l, { font: 'r', size: 10.5, color: '#1F55D6', link: l, ltr: true }))
    docs[docs.length - 1].gap = 11
  }
  box('فایل‌ها و لینک‌های مستندات', 'files', 'tangerine', docs.length ? docs : rowsOf('ثبت نشده', NONE))

  /* ---- سرصفحه و شماره صفحه ---- */
  const { count } = d.bufferedPageRange()
  for (let i = 1; i < count; i++) {
    d.switchToPage(i)
    const short = w.wrap(title, { font: 'b', size: 9.5 }, WIDTH - 130)[0]
    w.line(short, RIGHT, 38, { font: 'b', size: 9.5 })
    d.font('r').fontSize(9.5).fillColor(MUTE).text(b.code, PAGE.m, 38, { lineBreak: false })
    d.moveTo(PAGE.m, 62).lineTo(RIGHT, 62).lineWidth(.7).strokeColor(LINE).stroke()
    w.line(`صفحه ${fa(i + 1)} از ${fa(count)}`, RIGHT, PAGE.h - 42, { font: 'r', size: 9, color: MUTE })
    w.logo(PAGE.m, PAGE.h - 46, 38, BRAND, '#FFFFFF')
  }
  d.end()
  return done
}
