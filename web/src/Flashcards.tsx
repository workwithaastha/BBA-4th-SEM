import { useEffect, useMemo, useRef, useState } from 'react'
import Markdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { sfx } from './audio'
import { cardsFor, roman } from './content'
import type { Card, SubjectInfo } from './content'
import { gapIfGraded, getFc, getSr, gradeSr, isDue, resetSr, setFc, touchDay } from './store'
import { toast } from './toast'
import Icon from './Icon'

const shuffle = <T,>(a: T[]) => {
  const b = [...a]
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[b[i], b[j]] = [b[j], b[i]]
  }
  return b
}

type Scope = 'due' | 'all' | 'learning' | 'new'

/** Flip cards made from the notes' key terms and the short Q&A answers. Grades are saved per card. */
export default function Flashcards({ s, onChange }: { s: SubjectInfo; onChange?: () => void }) {
  const all = useMemo(() => cardsFor(s), [s])
  const [unit, setUnit] = useState(0)
  const [scope, setScope] = useState<Scope>(() => {
    const g = getFc(s.slug)
    const sr = getSr(s.slug)
    return cardsFor(s).some((c) => isDue(sr, c.id, g[c.id])) ? 'due' : 'all'
  })
  const [deck, setDeck] = useState<Card[] | null>(null)
  const [i, setI] = useState(0)
  const [flip, setFlip] = useState(false)
  const [grades, setGrades] = useState(() => getFc(s.slug))
  const [session, setSession] = useState({ know: 0, learn: 0 })
  const units = [...new Set(all.map((c) => c.unit))].sort()
  const root = useRef<HTMLDivElement>(null)

  const inUnit = all.filter((c) => !unit || c.unit === unit)
  const sr = getSr(s.slug)
  const dueOf = (cs: Card[]) => cs.filter((c) => isDue(sr, c.id, grades[c.id]))
  const dueN = dueOf(inUnit).length
  const pool = inUnit.filter((c) =>
    scope === 'all' ? true : scope === 'due' ? isDue(sr, c.id, grades[c.id]) : scope === 'learning' ? grades[c.id] === 0 : grades[c.id] === undefined,
  )
  const knownN = inUnit.filter((c) => grades[c.id] === 1).length
  const learnN = inUnit.filter((c) => grades[c.id] === 0).length

  const start = () => {
    setDeck(shuffle(pool))
    setI(0)
    setFlip(false)
    setSession({ know: 0, learn: 0 })
  }
  const grade = (v: 0 | 1) => {
    if (!deck) return
    const c = deck[i]
    setFc(s.slug, c.id, v)
    gradeSr(s.slug, c.id, v === 1)
    setGrades(getFc(s.slug))
    touchDay()
    onChange?.()
    sfx.pop?.()
    setSession((x) => (v ? { ...x, know: x.know + 1 } : { ...x, learn: x.learn + 1 }))
    setFlip(false)
    if (i + 1 >= deck.length) {
      setI(deck.length)
      toast(v ? 'Deck finished! Great recall, Astha!' : 'Deck finished! Revisit the ones you are still learning.')
    } else setI(i + 1)
  }

  useEffect(() => {
    if (!deck || i >= deck.length) return
    const key = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest('input,textarea,select')) return
      if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault()
        setFlip((f) => !f)
      } else if (e.key === 'ArrowRight') grade(1)
      else if (e.key === 'ArrowLeft') grade(0)
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  })

  if (!all.length) return <p className="empty-note">No flashcards for this subject yet.</p>

  if (!deck) {
    return (
      <div className="fc-setup">
        <div className="fc-stats">
          <span className="i-row"><Icon name="cards" size={17} /> {inUnit.length} cards</span>
          <span className="okc">✓ {knownN} known</span>
          <span className="i-row"><Icon name="redo" size={17} /> {learnN} still learning</span>
        </div>
        <p className="muted">Cards come from the key terms in your notes and the short Q&amp;A answers. Cards you know come back after a longer gap (1, 3, 7, 14, then 30 days); cards you miss come back today. Tap a card to flip it.</p>
        {dueN > 0 ? (
          <button
            className="primary wide fc-due"
            onClick={() => {
              setScope('due')
              setDeck(shuffle(inUnit.filter((c) => isDue(sr, c.id, grades[c.id]))))
              setI(0)
              setFlip(false)
              setSession({ know: 0, learn: 0 })
            }}
          >
            Review {dueN} due card{dueN === 1 ? '' : 's'} today →
          </button>
        ) : (
          knownN + learnN > 0 && <p className="fc-caught">You are all caught up. No cards are due today.</p>
        )}
        <label className="field">
          <span>Unit</span>
          <select value={unit} onChange={(e) => setUnit(Number(e.target.value))}>
            <option value={0}>All units ({all.length})</option>
            {units.map((u) => (
              <option key={u} value={u}>
                Unit {roman(u)} ({all.filter((c) => c.unit === u).length})
              </option>
            ))}
          </select>
        </label>
        <div className="chips" role="group" aria-label="Which cards">
          {(
            [
              ['due', `Due today (${dueN})`],
              ['all', `All (${inUnit.length})`],
              ['learning', `Still learning (${learnN})`],
              ['new', `Not seen yet (${inUnit.length - knownN - learnN})`],
            ] as const
          ).map(([k, l]) => (
            <button key={k} className={scope === k ? 'chip on' : 'chip'} onClick={() => setScope(k)}>
              {l}
            </button>
          ))}
        </div>
        <button className="primary wide" disabled={!pool.length} onClick={start}>
          {pool.length ? `Start ${pool.length} cards →` : 'No cards in this group'}
        </button>
        {knownN + learnN > 0 && (
          <button
            className="ghost small"
            onClick={() => {
              inUnit.forEach((c) => setFc(s.slug, c.id, null))
              resetSr(s.slug, inUnit.map((c) => c.id))
              setGrades(getFc(s.slug))
              onChange?.()
            }}
          >
            Reset my card progress{unit ? ` for Unit ${roman(unit)}` : ''}
          </button>
        )}
      </div>
    )
  }

  if (i >= deck.length) {
    return (
      <div className="fc-setup fc-done">
        <h2>Deck finished</h2>
        <div className="fc-stats">
          <span className="okc">✓ {session.know} knew it</span>
          <span className="i-row"><Icon name="redo" size={17} /> {session.learn} to revise</span>
        </div>
        <div className="row">
          {session.learn > 0 && (
            <button
              className="primary"
              onClick={() => {
                const again = deck.filter((c) => getFc(s.slug)[c.id] === 0)
                setDeck(shuffle(again))
                setI(0)
                setSession({ know: 0, learn: 0 })
              }}
            >
              Practise the ones I missed
            </button>
          )}
          <button className="ghost" onClick={() => setDeck(null)}>
            Back to deck options
          </button>
        </div>
      </div>
    )
  }

  const c = deck[i]
  return (
    <div className="fc-wrap" ref={root}>
      <div className="fc-top">
        <button className="ghost small" onClick={() => setDeck(null)}>
          ← Deck options
        </button>
        <span className="muted">
          {i + 1} / {deck.length} · Unit {roman(c.unit)} · {c.kind === 'term' ? 'Key term' : 'Q&A'}
        </span>
      </div>
      <div className="progress thin" aria-hidden>
        <span style={{ width: `${(i / deck.length) * 100}%` }} />
      </div>
      <button className={flip ? 'fc-card flip' : 'fc-card'} onClick={() => setFlip((f) => !f)} aria-label={flip ? 'Show the question' : 'Show the answer'}>
        <span className="fc-face fc-front">
          <small>{c.kind === 'term' ? 'What is…' : 'Question'}</small>
          <b>{c.front}</b>
          <i>Tap to flip</i>
        </span>
        <span className="fc-face fc-back md">
          <small>Answer</small>
          <Markdown remarkPlugins={[remarkGfm]}>{c.back}</Markdown>
        </span>
      </button>
      <div className="fc-actions">
        <button className="fc-btn learn" onClick={() => grade(0)}>
          <Icon name="redo" size={17} /> Still learning <kbd>←</kbd>
          <em>back today</em>
        </button>
        <button className="fc-btn know" onClick={() => grade(1)}>
          <Icon name="check" size={17} /> I know it <kbd>→</kbd>
          <em>back in {gapIfGraded(s.slug, c.id, true)} day{gapIfGraded(s.slug, c.id, true) === 1 ? '' : 's'}</em>
        </button>
      </div>
      <p className="muted center">Space flips the card.</p>
    </div>
  )
}
