import syllabus from '../../content/syllabus.json'
import { noteSections, parseQa, subjects } from './content'

export type Kind = 'syllabus' | 'notes' | 'qa' | 'mcq'
export type Entry = {
  kind: Kind
  slug: string
  unit: number
  /** Heading shown for the hit. */
  title: string
  /** Plain text searched and used for snippets. */
  text: string
  /** Section or question id to scroll to (notes heading id, "qa-Q7"). */
  anchor?: string
}

const plain = (md: string) =>
  md
    .replace(/^::anim .*$/gm, '')
    .replace(/\|/g, ' ')
    .replace(/^[-: |]+$/gm, ' ')
    .replace(/[*_`#>]/g, '')
    .replace(/^\s*[-+]\s+/gm, '')
    .replace(/\[(.*?)\]\(.*?\)/g, '$1')
    .replace(/\s+/g, ' ')
    .trim()

let cache: Entry[] | null = null
export function index(): Entry[] {
  if (cache) return cache
  const out: Entry[] = []
  for (const s of subjects) {
    for (const u of s.units) {
      if (u.notes)
        for (const sec of noteSections(u.notes)) out.push({ kind: 'notes', slug: s.slug, unit: u.no, title: sec.title, text: plain(sec.body), anchor: sec.id })
      if (u.qa)
        for (const g of parseQa(u.qa))
          for (const it of g.items) out.push({ kind: 'qa', slug: s.slug, unit: u.no, title: `${it.id}. ${it.q}`, text: plain(it.a.join('\n')), anchor: `qa-${it.id}` })
      for (const m of u.mcqs) out.push({ kind: 'mcq', slug: s.slug, unit: u.no, title: m.question, text: `${m.options.join(' · ')} — ${m.explanation}` })
    }
  }
  for (const sub of syllabus.subjects as { slug: string; units: { no: number; title: string; topics: string[] }[] }[]) {
    for (const u of sub.units) for (const t of u.topics) out.push({ kind: 'syllabus', slug: sub.slug, unit: u.no, title: t, text: u.title })
  }
  cache = out
  return out
}

const STOP = new Set(['the', 'and', 'of', 'to', 'in', 'a', 'an', 'for', 'on', 'with', 'is', 'are', 'its', 'by', 'or', 'as', 'at', 'from'])
/** Spelling variants treated as one word (Seth/Sheth, and -ise/-ize: the syllabus uses US spelling, the notes UK). */
const norm = (s: string) => s.toLowerCase().replace(/sheth/g, 'seth').replace(/is(ation|ing|ed|e)\b/g, 'iz$1')
export const tokens = (q: string) => norm(q).split(/[^a-z0-9&]+/).filter((t) => t.length > 1 && !STOP.has(t))

/** Position of the first match, or -1. Matches whole word prefixes first so "pric" finds "pricing". */
const find = (hay: string, t: string) => hay.indexOf(t)

export type Hit = Entry & { score: number; snippet: string; at: number }

export function search(q: string, kinds: Set<Kind>, slug: string): Hit[] {
  const toks = tokens(q)
  if (!toks.length) return []
  const phrase = norm(q.trim())
  const hits: Hit[] = []
  for (const e of index()) {
    if (!kinds.has(e.kind) || (slug && e.slug !== slug)) continue
    const title = norm(e.title)
    const text = norm(e.text)
    let score = 0
    let ok = true
    let at = -1
    for (const t of toks) {
      const inTitle = find(title, t) >= 0
      const p = find(text, t)
      if (!inTitle && p < 0) {
        ok = false
        break
      }
      score += (inTitle ? 6 : 0) + (p >= 0 ? 2 : 0)
      if (at < 0 && p >= 0) at = p
    }
    if (!ok) continue
    if (title.includes(phrase)) score += 12
    if (text.includes(phrase)) score += 6
    if (e.kind === 'syllabus') score += 3
    if (e.kind === 'notes') score += 1
    if (e.kind === 'mcq') score -= 3
    const from = Math.max(0, at - 50)
    const snippet = at < 0 ? e.text.slice(0, 130) : (from > 0 ? '…' : '') + e.text.slice(from, at + 160) + (at + 160 < e.text.length ? '…' : '')
    hits.push({ ...e, score, snippet, at })
  }
  return hits.sort((a, b) => b.score - a.score)
}

/** Which note sections of a subject cover a syllabus topic (all its words appear). Best matches first. */
export function coverage(slug: string, unit: number, topic: string): Entry[] {
  const toks = tokens(topic)
  if (!toks.length) return []
  return index()
    .filter((e) => e.kind === 'notes' && e.slug === slug)
    .map((e) => {
      const title = norm(e.title)
      const text = norm(e.text)
      const hit = toks.every((t) => title.includes(t) || text.includes(t))
      const inTitle = toks.every((t) => title.includes(t))
      return { e, s: hit ? (inTitle ? 10 : 4) + (e.unit === unit ? 5 : 0) : 0 }
    })
    .filter((x) => x.s > 0)
    .sort((a, b) => b.s - a.s)
    .map((x) => x.e)
}

export const syllabusSubjects = () => syllabus.subjects as { slug: string; name: string; units: { no: number; title: string; topics: string[] }[] }[]
