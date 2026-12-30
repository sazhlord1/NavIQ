/**
 * متن فارسی‌ای که از PDF کپی می‌شود دو عیب رایج دارد: ترتیب کلمه‌های هر سطر برعکس است و وسط جمله‌ها سطر می‌شکند.
 * اینجا فقط وقتی نشانه‌ها روشن باشد دست به متن می‌زنیم؛ متن سالم، فهرست و سطربندی عمدی عیناً برمی‌گردد.
 */
const set = (s: string) => new Set(s.split(' '))
const VERB = set('است هست نیست نیستند هستند بود بودند شد شدند شود شوند کند کنند کرد کردند دارد دارند داشت دهد دهند داد گیرد گیرند تواند توانند باشد باشند رسد گوید گویند بگویند آید آیند خواهد')
const PREP = set('از به با در برای تا بر بدون درباره')
const CONJ = set('و که اما زیرا ولی چون اگر یا')
const DET = set('این آن همین همان یک هر چند هیچ')
const MARK = /^[.؛،:!؟?…]+$/
const bare = (w: string) => w.replace(/[.؛،:!؟?…«»()"]+$/, '').replace(/^[«»()"]+/, '')
const isMi = (w: string) => w === 'می' || w === 'نمی'
const verbal = (w: string) => VERB.has(w) || /^(?!تر$|ها$).{2,}(ند|ید|یم|د|م)$/.test(w)
const ltr = (w: string) => /[A-Za-z0-9]/.test(w) && !/[\u0600-\u06ff]/.test(w)

/** هر جفت کلمه‌ی کنارِ هم که در فارسی به این ترتیب نمی‌آید */
function odd(ws: string[]) {
  let n = 0
  for (let i = 0; i + 1 < ws.length; i++) {
    const a = bare(ws[i]), b = bare(ws[i + 1]), ended = a !== ws[i] || MARK.test(ws[i])
    if (isMi(b) && verbal(a) && !ended && !(ws[i + 2] && verbal(bare(ws[i + 2])))) n += 2
    if (MARK.test(ws[i]) && VERB.has(b)) n += 2
    else if (ended) continue
    if (CONJ.has(a) && VERB.has(b)) n++
    if ((PREP.has(a) || DET.has(a)) && (b === 'را' || CONJ.has(b) || isMi(b) || MARK.test(ws[i + 1]))) n += 2
    if (DET.has(a) && PREP.has(b)) n++
  }
  return n
}
const words = (l: string) => l.trim().split(/\s+/).filter(Boolean)
function flip(ws: string[]) {
  const r = [...ws].reverse()
  // نام‌ها و عددهای لاتین ترتیب خودشان را دارند
  for (let i = 0; i < r.length; i++) if (ltr(r[i])) { let j = i; while (j < r.length && ltr(r[j])) j++; r.splice(i, j - i, ...r.slice(i, j).reverse()); i = j }
  return r
}
const clean = (s: string) => s.replace(/\s+([.؛،:!؟?…»)])/g, '$1').replace(/([«(])\s+/g, '$1').replace(/ {2,}/g, ' ').trim()

export function tidy(text: string): string {
  const lines = text.replace(/\r/g, '').split('\n')
  const rows = lines.map(l => { const ws = words(l), back = flip(ws); return { ws, back, bad: odd(ws), good: odd(back) } })
  const bad = rows.reduce((n, r) => n + r.bad, 0), good = rows.reduce((n, r) => n + r.good, 0)
  const reversed = bad >= 4 && bad >= good * 3
  const full = lines.filter(l => l.trim())
  // سطری که به «و»، «از» یا «این» ختم شده و سطر بعدی دارد، وسط جمله شکسته است
  const cut = lines.filter((l, i) => { const w = words(l).at(-1); return !!w && !!lines[i + 1]?.trim() && (PREP.has(w) || DET.has(w) || (CONJ.has(w)) || w === 'می' || w === 'را') }).length
  if (!reversed && !(full.length >= 3 && cut >= 2 && cut >= full.length * .15)) return text
  const out = rows.map(({ ws, back, bad, good }) => {
    // جمله‌ی فارسی با فعل تمام می‌شود، نه شروع
    const real = ws.filter(w => !MARK.test(w)), ends = +VERB.has(bare(real.at(-1) ?? '')), starts = +VERB.has(bare(real[0] ?? ''))
    if (reversed && good + ends <= bad + starts) return clean(back.join(' '))
    // سطری که ترتیبش درست است ولی نقطه‌ی پایانش اول آمده
    let k = 0; while (reversed && k < ws.length && MARK.test(ws[k])) k++
    return clean([...ws.slice(k), ...ws.slice(0, k)].join(' '))
  })
  const long = Math.max(...out.map(l => l.length))
  let res = ''
  out.forEach((l, i) => {
    if (!l) { if (res && !res.endsWith('\n\n')) res = res.trimEnd() + '\n\n'; return }
    const prev = out[i - 1] ?? '', item = /^([-•*–]|[\d۰-۹]+[.)-])\s*/.test(l)
    const stop = !prev || item || (/[.!؟?:]$/.test(prev) && prev.length < long * .6)
    res += res && !res.endsWith('\n') ? (stop ? '\n' : ' ') + l : l
  })
  return res.trim()
}
