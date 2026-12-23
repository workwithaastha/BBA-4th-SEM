// Study content lives in /content at the repo root and is shared with the future mobile app.
// Notes and Q&A markdown files are split into units by their "## Unit N: Title" headings.
import cbMcqs from '../../content/subjects/consumer-behaviour/mcqs.json'
import cbNotes from '../../content/subjects/consumer-behaviour/notes.md?raw'
import cbQa from '../../content/subjects/consumer-behaviour/qa.md?raw'
import smMcqs from '../../content/subjects/sales-management/mcqs.json'
import smNotes from '../../content/subjects/sales-management/notes.md?raw'
import smQa from '../../content/subjects/sales-management/qa.md?raw'
import fmMcqs from '../../content/subjects/financial-management/mcqs.json'
import fmQa from '../../content/subjects/financial-management/qa.md?raw'
import fmNotes from '../../content/subjects/financial-management/notes.md?raw'
import pmMcqs from '../../content/subjects/production-management/mcqs.json'
import pmNotes from '../../content/subjects/production-management/notes.md?raw'
import pmQa from '../../content/subjects/production-management/qa.md?raw'

export type Mcq = { id: number; unit: number; question: string; options: string[]; answer: number; explanation: string }
export type Unit = { no: number; title: string; notes?: string; qa?: string; mcqs: Mcq[] }
export type Extra = { id: string; title: string; emoji: string; body: string }
export type SubjectInfo = {
  slug: string
  code: string
  name: string
  emoji: string
  intro?: string
  units: Unit[]
  extras: Extra[]
  mcqs: Mcq[]
}

const ROMAN: Record<string, number> = { i: 1, ii: 2, iii: 3, iv: 4, v: 5 }

function splitDoc(md: string) {
  const intro: string[] = []
  const secs: { title: string; body: string[] }[] = []
  let cur: { title: string; body: string[] } | null = null
  for (const line of md.split('\n')) {
    if (line.startsWith('## ')) {
      cur = { title: line.slice(3).trim(), body: [] }
      secs.push(cur)
    } else if (cur) cur.body.push(line)
    else intro.push(line)
  }
  return {
    intro: intro.filter((l) => !l.startsWith('# ')).join('\n').trim(),
    secs: secs.map((s) => ({ title: s.title, body: s.body.join('\n').replace(/\n*-{3,}\s*$/, '').trim() })),
  }
}

const parseUnitTitle = (t: string) => {
  const m = t.match(/^unit\s+(i{1,3}|iv|v)\b\s*[:\-–]?\s*(.*)$/i)
  return m ? { no: ROMAN[m[1].toLowerCase()], title: m[2].trim() } : null
}

function build(base: Omit<SubjectInfo, 'units' | 'extras' | 'intro' | 'mcqs'>, notesMd: string | undefined, qaMd: string | undefined, mcqs: Mcq[]): SubjectInfo {
  const units = new Map<number, Unit>()
  const extras: Extra[] = []
  const unit = (no: number, title: string) => {
    if (!units.has(no)) units.set(no, { no, title, mcqs: mcqs.filter((m) => m.unit === no) })
    return units.get(no)!
  }
  let intro: string | undefined
  for (const [kind, md] of [['notes', notesMd], ['qa', qaMd]] as const) {
    if (!md) continue
    const doc = splitDoc(md)
    if (kind === 'notes') intro = doc.intro || undefined
    for (const s of doc.secs) {
      const u = parseUnitTitle(s.title)
      if (u) unit(u.no, u.title)[kind] = s.body
      else
        extras.push({
          id: `${kind}-${s.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
          title: s.title.replace(/:.*/, ''),
          emoji: /formula/i.test(s.title) ? '📐' : '🎯',
          body: s.body,
        })
    }
  }
  return { ...base, intro, units: [...units.values()].sort((a, b) => a.no - b.no), extras, mcqs }
}

export const subjects: SubjectInfo[] = [
  build({ slug: 'consumer-behaviour', code: 'BBA N 401', name: 'Consumer Behaviour', emoji: '🛍️' }, cbNotes, cbQa, cbMcqs.mcqs),
  build({ slug: 'financial-management', code: 'BBA N 402', name: 'Financial Management', emoji: '💰' }, fmNotes, fmQa, fmMcqs.mcqs),
  build({ slug: 'production-management', code: 'BBA N 403', name: 'Production Management', emoji: '🏭' }, pmNotes, pmQa, pmMcqs.mcqs),
  build({ slug: 'sales-management', code: 'BBA N 404', name: 'Sales Management', emoji: '🤝' }, smNotes, smQa, smMcqs.mcqs),
]

export const getSubject = (slug: string) => subjects.find((s) => s.slug === slug)
export const readyParts = (s: SubjectInfo) =>
  [s.units.some((u) => u.notes) && 'Notes', s.mcqs.length > 0 && 'MCQs', s.units.some((u) => u.qa) && 'Q&A'].filter(Boolean) as string[]
export const roman = (n: number) => ['', 'I', 'II', 'III', 'IV', 'V'][n] ?? String(n)
