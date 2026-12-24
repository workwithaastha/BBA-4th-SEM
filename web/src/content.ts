// Study content lives in /content at the repo root and is shared with the future mobile app.
// Notes and Q&A markdown files are split into units by their "## Unit N: Title" headings.
import cbMcqs from '../../content/subjects/consumer-behaviour/mcqs.json'
import cbNotes from '../../content/subjects/consumer-behaviour/notes.md?raw'
import cbQa from '../../content/subjects/consumer-behaviour/qa.md?raw'
import cbCards from '../../content/subjects/consumer-behaviour/flashcards.md?raw'
import smMcqs from '../../content/subjects/sales-management/mcqs.json'
import smNotes from '../../content/subjects/sales-management/notes.md?raw'
import smQa from '../../content/subjects/sales-management/qa.md?raw'
import smCards from '../../content/subjects/sales-management/flashcards.md?raw'
import fmMcqs from '../../content/subjects/financial-management/mcqs.json'
import fmQa from '../../content/subjects/financial-management/qa.md?raw'
import fmCards from '../../content/subjects/financial-management/flashcards.md?raw'
import fmNotes from '../../content/subjects/financial-management/notes.md?raw'
import pmMcqs from '../../content/subjects/production-management/mcqs.json'
import pmNotes from '../../content/subjects/production-management/notes.md?raw'
import pmQa from '../../content/subjects/production-management/qa.md?raw'
import pmCards from '../../content/subjects/production-management/flashcards.md?raw'
import dmMcqs from '../../content/subjects/digital-marketing/mcqs.json'
import dmNotes from '../../content/subjects/digital-marketing/notes.md?raw'
import dmQa from '../../content/subjects/digital-marketing/qa.md?raw'
import dmCards from '../../content/subjects/digital-marketing/flashcards.md?raw'

export type Mcq = { id: number; unit: number; question: string; options: string[]; answer: number; explanation: string }
export type Unit = { no: number; title: string; notes?: string; qa?: string; cards?: string; mcqs: Mcq[] }
export type Extra = { id: string; title: string; icon: 'note' | 'target'; body: string }
export type SubjectInfo = {
  slug: string
  code: string
  name: string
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

function build(base: Omit<SubjectInfo, 'units' | 'extras' | 'intro' | 'mcqs'>, notesMd: string | undefined, qaMd: string | undefined, cardsMd: string | undefined, mcqs: Mcq[]): SubjectInfo {
  const units = new Map<number, Unit>()
  const extras: Extra[] = []
  const unit = (no: number, title: string) => {
    if (!units.has(no)) units.set(no, { no, title, mcqs: mcqs.filter((m) => m.unit === no) })
    return units.get(no)!
  }
  let intro: string | undefined
  for (const [kind, md] of [['notes', notesMd], ['qa', qaMd], ['cards', cardsMd]] as const) {
    if (!md) continue
    const doc = splitDoc(md)
    if (kind === 'notes') intro = doc.intro || undefined
    for (const s of doc.secs) {
      const u = parseUnitTitle(s.title)
      if (u) unit(u.no, u.title)[kind] = s.body
      else if (kind === 'cards') continue
      else
        extras.push({
          id: `${kind}-${s.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
          title: s.title.replace(/:.*/, ''),
          icon: /formula/i.test(s.title) ? 'note' : 'target',
          body: s.body,
        })
    }
  }
  return { ...base, intro, units: [...units.values()].sort((a, b) => a.no - b.no), extras, mcqs }
}

export const subjects: SubjectInfo[] = [
  build({ slug: 'consumer-behaviour', code: 'BBA N 401', name: 'Consumer Behaviour' }, cbNotes, cbQa, cbCards, cbMcqs.mcqs),
  build({ slug: 'financial-management', code: 'BBA N 402', name: 'Financial Management' }, fmNotes, fmQa, fmCards, fmMcqs.mcqs),
  build({ slug: 'production-management', code: 'BBA N 403', name: 'Production Management' }, pmNotes, pmQa, pmCards, pmMcqs.mcqs),
  build({ slug: 'sales-management', code: 'BBA N 404', name: 'Sales Management' }, smNotes, smQa, smCards, smMcqs.mcqs),
  build({ slug: 'digital-marketing', code: 'DM Specialization', name: 'Digital Marketing' }, dmNotes, dmQa, dmCards, dmMcqs.mcqs),
]

export const getSubject = (slug: string) => subjects.find((s) => s.slug === slug)
export const readyParts = (s: SubjectInfo) =>
  [s.units.some((u) => u.notes) && 'Notes', s.mcqs.length > 0 && 'MCQs', s.units.some((u) => u.qa) && 'Q&A'].filter(Boolean) as string[]
export const roman = (n: number) => ['', 'I', 'II', 'III', 'IV', 'V'][n] ?? String(n)

// ---- Pieces parsed out of the notes and Q&A, used by bookmarks and flashcards ----

export const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
const hash = (s: string) => {
  let h = 5381
  for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0
  return (h >>> 0).toString(36)
}

export type Section = { id: string; title: string; body: string }
/** A unit's notes split at its "### " sub-headings (text before the first one is dropped). */
export function noteSections(md: string): Section[] {
  const out: Section[] = []
  let cur: { title: string; body: string[] } | null = null
  const flush = () => cur && out.push({ id: slugify(cur.title), title: cur.title, body: cur.body.join('\n').replace(/\n*-{3,}\s*$/, '').trim() })
  for (const line of md.split('\n')) {
    if (line.startsWith('### ')) {
      flush()
      cur = { title: line.slice(4).trim(), body: [] }
    } else cur?.body.push(line)
  }
  flush()
  return out
}

export type QaItem = { id: string; q: string; a: string[] }
export type QaGroup = { title: string; items: QaItem[] }
const qaItemRe = /^\*\*([QN]\d+)\.\s*(.+?)\*\*\s*$/
export function parseQa(body: string): QaGroup[] {
  const groups: QaGroup[] = []
  let group: QaGroup | null = null
  let item: QaItem | null = null
  for (const line of body.split('\n')) {
    if (line.startsWith('### ')) {
      group = { title: line.slice(4).trim(), items: [] }
      groups.push(group)
      item = null
      continue
    }
    const m = line.match(qaItemRe)
    if (m) {
      if (!group) {
        group = { title: 'Questions', items: [] }
        groups.push(group)
      }
      item = { id: m[1], q: m[2], a: [] }
      group.items.push(item)
      continue
    }
    if (item) item.a.push(line)
  }
  return groups.filter((g) => g.items.length)
}

export type Card = { id: string; unit: number; kind: 'term' | 'qa'; front: string; back: string }
const termRe = /^\s*(?:[-*]\s+)?\*\*([^*]{2,60})\*\*\s*(?::|\u2013|\u2014|-)\s*(.{25,})$/
const clean = (s: string) => s.replace(/\*\*/g, '').replace(/\s+/g, ' ').trim()
/** Flashcards built straight from the notes (bold term: meaning) and the short Q&A answers. */
export function cardsFor(s: SubjectInfo): Card[] {
  const cards: Card[] = []
  const seen = new Set<string>()
  const add = (unit: number, kind: Card['kind'], front: string, back: string) => {
    const key = front.toLowerCase()
    if (seen.has(key) || !back.trim()) return
    seen.add(key)
    cards.push({ id: `${unit}:${kind[0]}:${hash(front)}`, unit, kind, front, back })
  }
  for (const u of s.units) {
    for (const line of (u.notes ?? '').split('\n')) {
      const m = line.match(termRe)
      if (m) add(u.no, 'term', clean(m[1]), m[2].trim())
    }
    for (const line of (u.cards ?? '').split('\n')) {
      const m = line.match(termRe)
      if (m) add(u.no, 'term', clean(m[1]), m[2].trim())
    }
    for (const g of u.qa ? parseQa(u.qa) : []) {
      if (!/short/i.test(g.title)) continue
      for (const it of g.items) add(u.no, 'qa', it.q.replace(/\s*\(\d+\s*marks?\)/i, ''), it.a.join('\n').trim())
    }
  }
  return cards
}
