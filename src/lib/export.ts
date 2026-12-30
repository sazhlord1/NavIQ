import { answerText, FILE_CATEGORIES, isVisible, labelOf, linksKey, SECTIONS, type Answers, type FileCategory } from './form'

export type ExportFile = { category: FileCategory; name: string; size: number; url: string }
export type Brief = {
  code: string; projectId: string; title: string; version: number; owner: string; createdAt: string; sentAt: string | null
  answers: Answers; files: ExportFile[]; percent: number
}

/** اکسل متنِ شروع‌شده با = + - @ را فرمول می‌بیند؛ با ' خنثی می‌شود. */
const cell = (s: string) => `"${(/^[=+\-@\t\r]/.test(s) ? `'${s}` : s).replace(/"/g, '""')}"`

export function toCsv(b: Brief): Buffer {
  const rows = [['شناسه سؤال', 'دسته', 'سؤال', 'پاسخ', 'وضعیت'], ['project_code', 'پروژه', 'کد پروژه', b.code, ''], ['version', 'پروژه', 'نسخه', String(b.version), ''], ['owner', 'پروژه', 'ناشر', b.owner, ''], ['completeness', 'پروژه', 'تکمیل اطلاعات (درصد)', String(b.percent), '']]
  for (const s of SECTIONS) for (const q of s.screens.flatMap(x => x.questions)) {
    if (!isVisible(q, b.answers) || q.id === 'f_sponsorship_inline') continue
    const files = q.type === 'files' ? b.files.filter(f => f.category === q.category).map(f => `${f.name}: ${f.url}`) : []
    const text = [answerText(q, b.answers), ...files].filter(Boolean).join('\n')
    rows.push([q.id, s.title, labelOf(q, b.answers), text || 'ثبت نشده', q.required ? 'اجباری' : 'اختیاری'])
  }
  return Buffer.from('\ufeff' + rows.map(r => r.map(cell).join(',')).join('\r\n') + '\r\n', 'utf8')
}

export function toJson(b: Brief): Buffer {
  const answers = SECTIONS.flatMap(s => s.screens.flatMap(x => x.questions).filter(q => q.type !== 'files' && isVisible(q, b.answers)).map(q => ({
    questionId: q.id, section: s.id, label: labelOf(q, b.answers), required: !!q.required,
    value: b.answers[q.id] ?? null, other: b.answers[`${q.id}__other`] ?? null, text: answerText(q, b.answers),
  })))
  const files = (Object.keys(FILE_CATEGORIES) as FileCategory[]).map(c => ({
    category: c, folder: FILE_CATEGORIES[c].folder, title: FILE_CATEGORIES[c].title,
    files: b.files.filter(f => f.category === c).map(({ name, size, url }) => ({ name, size, url })), links: b.answers[linksKey(c)] ?? [],
  }))
  const { code, projectId, title, version, owner, createdAt, sentAt, percent } = b
  return Buffer.from(JSON.stringify({ projectId, code, title, version, owner, createdAt, sentAt, formStatus: version ? 'submitted' : 'draft', completeness: percent, answers, files }, null, 2))
}

export const fileName = (code: string, title: string) => `${code} ${title.replace(/[^\p{L}\p{M}\p{N}\u200c ._-]/gu, ' ').replace(/\s+/g, ' ').trim().slice(0, 60)}`.trim()
