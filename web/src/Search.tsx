import { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { roman, subjects } from './content'
import { coverage, search, syllabusSubjects, tokens } from './searchIndex'
import type { Hit, Kind } from './searchIndex'
import type { Last } from './store'
import Icon, { Emblem } from './Icon'
import type { IconName } from './Icon'

const KINDS: { id: Kind; label: string; icon: IconName }[] = [
  { id: 'syllabus', label: 'Syllabus topics', icon: 'map' },
  { id: 'notes', label: 'Notes', icon: 'book' },
  { id: 'qa', label: 'Q&A', icon: 'pen' },
  { id: 'mcq', label: 'MCQs', icon: 'check' },
]
const TAB: Record<Kind, Last['tab']> = { syllabus: 'notes', notes: 'notes', qa: 'qa', mcq: 'quiz' }
const I = ({ k }: { k: Kind }) => <Icon name={KINDS.find((x) => x.id === k)!.icon} size={14} />
const short = (t: string) => t.replace(/\s*\(.*\)$/, '')

function mark(text: string, toks: string[]): ReactNode {
  if (!toks.length) return text
  const re = new RegExp(`(${toks.map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/seth/g, 's(?:h)?eth').replace(/iz/g, 'i[sz]')).join('|')})`, 'gi')
  return text.split(re).map((p, i) => (i % 2 ? <mark key={i}>{p}</mark> : p))
}

/** Search across the syllabus, notes, Q&A and MCQs. With no query it shows the syllabus map and which topics the notes cover. */
export default function Search({ onBack, onOpen }: { onBack: () => void; onOpen: (slug: string, from: Last) => void }) {
  const [q, setQ] = useState('')
  const dq = useDeferredValue(q)
  const [kinds, setKinds] = useState<Set<Kind>>(() => new Set(KINDS.map((k) => k.id)))
  const [slug, setSlug] = useState('')
  const [limit, setLimit] = useState(30)
  const input = useRef<HTMLInputElement>(null)
  useEffect(() => input.current?.focus(), [])
  useEffect(() => setLimit(30), [dq, slug, kinds])

  const toks = useMemo(() => tokens(dq), [dq])
  const hits = useMemo(() => search(dq, kinds, slug), [dq, kinds, slug])
  const counts = useMemo(() => {
    const all = search(dq, new Set(KINDS.map((k) => k.id)), slug)
    return Object.fromEntries(KINDS.map((k) => [k.id, all.filter((h) => h.kind === k.id).length])) as Record<Kind, number>
  }, [dq, slug])
  const map = useMemo(
    () =>
      syllabusSubjects().map((s) => ({
        ...s,
        units: s.units.map((u) => ({ ...u, topics: u.topics.map((t) => ({ t, cov: coverage(s.slug, u.no, t) })) })),
      })),
    [],
  )
  const allTopics = map.flatMap((s) => s.units.flatMap((u) => u.topics))
  const covered = allTopics.filter((x) => x.cov.length).length

  const toggle = (k: Kind) =>
    setKinds((cur) => {
      const n = new Set(cur)
      if (n.has(k)) n.delete(k)
      else n.add(k)
      return n.size ? n : cur
    })
  const subName = (sl: string) => subjects.find((s) => s.slug === sl)
  const go = (h: { slug: string; unit: number; kind: Kind; anchor?: string }) => onOpen(h.slug, { slug: h.slug, no: h.unit, tab: TAB[h.kind], anchor: h.anchor })

  const Row = ({ h }: { h: Hit }) => {
    const sub = subName(h.slug)
    const cov = h.kind === 'syllabus' ? coverage(h.slug, h.unit, h.title).slice(0, 3) : []
    return (
      <li className="sr">
        <button className="sr-main" onClick={() => go(h.kind === 'syllabus' && cov[0] ? { ...cov[0], kind: 'notes' } : h)}>
          <span className="sr-meta">
            <span className={`sr-kind k-${h.kind}`}><I k={h.kind} />{KINDS.find((k) => k.id === h.kind)!.label}</span>
            {sub && <Emblem slug={sub.slug} size={18} />} {sub?.name} · Unit {roman(h.unit)}
          </span>
          <b className="sr-title">{mark(h.title, toks)}</b>
          <span className="sr-snip">{mark(h.snippet, toks)}</span>
        </button>
        {h.kind === 'syllabus' && (
          <span className="sr-cov">
            {cov.length ? (
              <>
                Covered in:{' '}
                {cov.map((c) => (
                  <button key={c.anchor} className="chip" onClick={() => go({ ...c, kind: 'notes' })}>
                    Unit {roman(c.unit)} · {short(c.title)}
                  </button>
                ))}
              </>
            ) : (
              <em>No matching notes section yet</em>
            )}
          </span>
        )}
      </li>
    )
  }

  return (
    <main className="subjects-page search-page">
      <div className="blob b1" />
      <div className="blob b2" />
      <div className="wrap col">
        <button className="back" onClick={onBack}>
          ← All subjects
        </button>
        <h1>Search</h1>
        <p className="lead">Find a topic across the syllabus, notes, Q&amp;A and MCQs of all five subjects.</p>

        <div className="search-bar">
          <input
            ref={input}
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Try: AIDA, EOQ, Howard Sheth, working capital, channel…"
            aria-label="Search"
            autoComplete="off"
          />
          {q && (
            <button className="ghost small" onClick={() => setQ('')}>
              Clear
            </button>
          )}
        </div>
        <div className="chips" role="group" aria-label="Subject">
          <button className={!slug ? 'chip on' : 'chip'} onClick={() => setSlug('')}>
            All subjects
          </button>
          {subjects.map((s) => (
            <button key={s.slug} className={slug === s.slug ? 'chip on' : 'chip'} onClick={() => setSlug(s.slug)}>
              <Emblem slug={s.slug} size={18} /> {s.name}
            </button>
          ))}
        </div>
        <div className="chips" role="group" aria-label="What to search">
          {KINDS.map((k) => (
            <button key={k.id} className={kinds.has(k.id) ? 'chip on' : 'chip'} aria-pressed={kinds.has(k.id)} onClick={() => toggle(k.id)}>
              <Icon name={k.icon} size={15} /> {k.label}
              {toks.length > 0 && ` (${counts[k.id]})`}
            </button>
          ))}
        </div>

        {toks.length > 0 ? (
          <>
            <p className="muted" aria-live="polite">
              {hits.length} result{hits.length === 1 ? '' : 's'} for “{dq.trim()}”
            </p>
            {hits.length === 0 && <p className="empty-note">Nothing found. Try fewer or simpler words, or check the spelling.</p>}
            <ul className="sr-list">
              {hits.slice(0, limit).map((h, i) => (
                <Row key={`${h.kind}${h.slug}${h.unit}${h.anchor ?? i}${i}`} h={h} />
              ))}
            </ul>
            {hits.length > limit && (
              <button className="ghost" onClick={() => setLimit((l) => l + 30)}>
                Show more ({hits.length - limit} left)
              </button>
            )}
          </>
        ) : (
          <>
            <h2 className="sec">Syllabus map</h2>
            <p className="muted">
              {covered} of {allTopics.length} syllabus topics have a matching section in your notes. Tap any topic to search it.
            </p>
            {map
              .filter((s) => !slug || s.slug === slug)
              .map((s) => (
                <details key={s.slug} className="syl" open={!!slug}>
                  <summary>
                    <Emblem slug={s.slug} size={22} /> <b>{s.name}</b>
                    <span className="muted">
                      {' '}
                      · {s.units.flatMap((u) => u.topics).filter((x) => x.cov.length).length}/{s.units.flatMap((u) => u.topics).length} topics in notes
                    </span>
                  </summary>
                  {s.units.map((u) => (
                    <div key={u.no} className="syl-unit">
                      <h3>
                        Unit {roman(u.no)} · {u.title}
                      </h3>
                      <div className="chips">
                        {u.topics.map(({ t, cov }) => (
                          <button key={t} className={cov.length ? 'chip topic ok' : 'chip topic'} title={cov.length ? `In notes: ${cov[0].title}` : 'Not found in notes by name'} onClick={() => setQ(t)}>
                            {cov.length ? '✓ ' : ''}
                            {t}
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                </details>
              ))}
          </>
        )}
      </div>
    </main>
  )
}
