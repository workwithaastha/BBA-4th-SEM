import { useEffect, useMemo, useRef, useState } from 'react'
import Markdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { sfx } from './audio'
import { cardsFor, roman } from './content'
import type { Card, SubjectInfo } from './content'
import { dayNum, gapIfGraded, getFc, getSr, gradeSr, isDue, resetSr, restoreSr, setFc, touchDay } from './store'
import type { Sr } from './store'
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
type Cat = 'new' | 'learning' | 'review' | 'master'
const UNIT_COL = ['var(--c1)', 'var(--c2)', 'var(--c3)', 'var(--c4)', 'var(--c5)']
const SWIPE = 110

/** Flip cards made from the notes' key terms and the short Q&A answers. Cards you know come back after a growing gap. */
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
  const [ansFirst, setAnsFirst] = useState(false)
  const [dx, setDx] = useState(0)
  const drag = useRef<{ x: number; moved: boolean } | null>(null)
  const lastGrade = useRef<{ id: string; fc: 0 | 1 | undefined; sr: Sr | undefined; v: 0 | 1; idx: number } | null>(null)
  const started = useRef(0)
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
  const catOf = (c: Card): Cat => {
    const e = sr[c.id]
    const g = grades[c.id]
    if (!e && g === undefined) return 'new'
    if (g === 0 || (e && e.box === 0)) return 'learning'
    if (e && e.box >= 4) return 'master'
    return 'review'
  }
  const cats = { new: 0, learning: 0, review: 0, master: 0 }
  inUnit.forEach((c) => cats[catOf(c)]++)
  const today = dayNum()
  const soon = (from: number, to: number) => inUnit.filter((c) => sr[c.id] && sr[c.id].due >= today + from && sr[c.id].due <= today + to).length

  const begin = (list: Card[]) => {
    setDeck(list)
    setI(0)
    setFlip(false)
    setSession({ know: 0, learn: 0 })
    lastGrade.current = null
    started.current = Date.now()
  }
  const start = () => begin(shuffle(pool))
  const grade = (v: 0 | 1) => {
    if (!deck || i >= deck.length) return
    const c = deck[i]
    lastGrade.current = { id: c.id, fc: grades[c.id], sr: getSr(s.slug)[c.id], v, idx: i }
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
  const undo = () => {
    const l = lastGrade.current
    if (!l) return
    setFc(s.slug, l.id, l.fc ?? null)
    restoreSr(s.slug, l.id, l.sr)
    setGrades(getFc(s.slug))
    onChange?.()
    setSession((x) => (l.v ? { ...x, know: Math.max(0, x.know - 1) } : { ...x, learn: Math.max(0, x.learn - 1) }))
    setI(l.idx)
    setFlip(false)
    lastGrade.current = null
  }

  useEffect(() => {
    if (!deck) return
    const key = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest('input,textarea,select')) return
      if (e.key === 'z' || e.key === 'Z') {
        undo()
        return
      }
      if (i >= deck.length) return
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

  /* ---------- setup ---------- */
  if (!deck) {
    const tot = Math.max(1, inUnit.length)
    const seg = (n: number) => `${(n / tot) * 100}%`
    return (
      <div className="fc-setup fc-setup2">
        <div className="fc-hero">
          <div className="fc-hero-n">
            <b>{dueN}</b>
            <span>due today</span>
          </div>
          <div className="fc-hero-t">
            {dueN > 0 ? (
              <button
                className="primary wide fc-due"
                onClick={() => {
                  setScope('due')
                  begin(shuffle(dueOf(inUnit)))
                }}
              >
                Review {dueN} due card{dueN === 1 ? '' : 's'} →
              </button>
            ) : (
              <p className="fc-caught">{knownN + learnN > 0 ? 'You are all caught up. No cards are due today.' : 'Pick a deck below to learn your first cards.'}</p>
            )}
            <p className="muted">
              Tomorrow <b>{soon(1, 1)}</b> · next 7 days <b>{soon(1, 7)}</b>
            </p>
          </div>
        </div>

        <div className="fc-mastery" role="img" aria-label={`${cats.new} new, ${cats.learning} learning, ${cats.review} reviewing, ${cats.master} mastered`}>
          <div className="fc-mbar">
            <i className="m-new" style={{ width: seg(cats.new) }} />
            <i className="m-learn" style={{ width: seg(cats.learning) }} />
            <i className="m-rev" style={{ width: seg(cats.review) }} />
            <i className="m-mas" style={{ width: seg(cats.master) }} />
          </div>
          <ul>
            <li><i className="m-new" /> New <b>{cats.new}</b></li>
            <li><i className="m-learn" /> Learning <b>{cats.learning}</b></li>
            <li><i className="m-rev" /> Reviewing <b>{cats.review}</b></li>
            <li><i className="m-mas" /> Mastered <b>{cats.master}</b></li>
          </ul>
        </div>

        <p className="muted">Cards you know come back after a longer gap (1, 3, 7, 14, then 30 days); cards you miss come back today. Tap a card to flip it, or swipe it right if you know it and left if you do not.</p>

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
        <div className="chips" role="group" aria-label="Card side">
          <button className={!ansFirst ? 'chip on' : 'chip'} onClick={() => setAnsFirst(false)}>
            Question first
          </button>
          <button className={ansFirst ? 'chip on' : 'chip'} onClick={() => setAnsFirst(true)}>
            Answer first
          </button>
        </div>
        <button className="primary wide" disabled={!pool.length} onClick={start}>
          {pool.length ? `Start ${pool.length} cards →` : 'No cards in this group'}
        </button>

        {!unit && (
          <div className="fc-units">
            <small>Progress by unit</small>
            {units.map((u) => {
              const cs = all.filter((c) => c.unit === u)
              const k = cs.filter((c) => grades[c.id] === 1).length
              return (
                <div key={u} className="u">
                  <span>Unit {roman(u)}</span>
                  <span className="pb">
                    <i style={{ width: `${(k / cs.length) * 100}%` }} />
                  </span>
                  <b>
                    {k}/{cs.length}
                  </b>
                </div>
              )
            })}
          </div>
        )}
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

  /* ---------- finished ---------- */
  if (i >= deck.length) {
    const tomorrow = all.filter((c) => getSr(s.slug)[c.id]?.due === dayNum() + 1).length
    const mins = Math.max(1, Math.round((Date.now() - started.current) / 60000))
    return (
      <div className="fc-setup fc-done">
        <h2>Deck finished</h2>
        <div className="qz-tiles">
          <div className="t ok"><Icon name="check" size={18} /><b>{session.know}</b><span>knew it</span></div>
          <div className="t bad"><Icon name="redo" size={18} /><b>{session.learn}</b><span>to revise</span></div>
          <div className="t"><Icon name="clock" size={18} /><b>{mins} min</b><span>this round</span></div>
          <div className="t"><Icon name="cards" size={18} /><b>{tomorrow}</b><span>due tomorrow</span></div>
        </div>
        <div className="row">
          {session.learn > 0 && (
            <button
              className="primary"
              onClick={() => begin(shuffle(deck.filter((c) => getFc(s.slug)[c.id] === 0)))}
            >
              Practise the ones I missed
            </button>
          )}
          {lastGrade.current && (
            <button className="ghost" onClick={undo}>
              Undo last card
            </button>
          )}
          <button className="ghost" onClick={() => setDeck(null)}>
            Back to deck options
          </button>
        </div>
      </div>
    )
  }

  /* ---------- card ---------- */
  const c = deck[i]
  const e = sr[c.id]
  const boxLabel = !e && grades[c.id] === undefined ? 'New card' : `Box ${e ? e.box : 0} of 5`
  const front = ansFirst ? <Markdown remarkPlugins={[remarkGfm]}>{c.back}</Markdown> : <b>{c.front}</b>
  const back = ansFirst ? <b>{c.front}</b> : <Markdown remarkPlugins={[remarkGfm]}>{c.back}</Markdown>
  const pointerUp = () => {
    const d = drag.current
    drag.current = null
    const moved = d?.moved
    const dist = dx
    setDx(0)
    if (Math.abs(dist) > SWIPE) grade(dist > 0 ? 1 : 0)
    else if (!moved) setFlip((f) => !f)
  }
  const pull = Math.min(1, Math.abs(dx) / SWIPE)
  return (
    <div className="fc-wrap" ref={root}>
      <div className="fc-top">
        <button className="ghost small" onClick={() => setDeck(null)}>
          ← Deck options
        </button>
        <span className="fc-live">
          <span className="okc">✓ {session.know}</span>
          <span className="lrn">↻ {session.learn}</span>
        </span>
        <span className="muted">
          {i + 1} / {deck.length} · Unit {roman(c.unit)} · {c.kind === 'term' ? 'Key term' : 'Q&A'}
        </span>
      </div>
      <div className="fc-dots" aria-hidden>
        {deck.length <= 60 ? (
          deck.map((d, k) => <i key={d.id + k} className={k < i ? 'done' : k === i ? 'cur' : ''} />)
        ) : (
          <div className="progress thin">
            <span style={{ width: `${(i / deck.length) * 100}%` }} />
          </div>
        )}
      </div>
      <div className="fc-stage">
        <span className="fc-hint left" style={{ opacity: dx < 0 ? pull : 0 }}>
          <Icon name="redo" size={18} /> Still learning
        </span>
        <span className="fc-hint right" style={{ opacity: dx > 0 ? pull : 0 }}>
          I know it <Icon name="check" size={18} />
        </span>
        <div
          role="button"
          tabIndex={0}
          className={`fc-card${flip ? ' flip' : ''}${dx ? ' drag' : ''}`}
          style={{ transform: dx ? `translateX(${dx}px) rotate(${dx / 28}deg)` : undefined, ['--ac' as string]: UNIT_COL[(c.unit - 1) % UNIT_COL.length] }}
          aria-label={flip ? 'Showing the answer. Press to show the question' : 'Showing the question. Press to show the answer'}
          onPointerDown={(ev) => {
            drag.current = { x: ev.clientX, moved: false }
            ev.currentTarget.setPointerCapture(ev.pointerId)
          }}
          onPointerMove={(ev) => {
            if (!drag.current) return
            const d = ev.clientX - drag.current.x
            if (Math.abs(d) > 8) drag.current.moved = true
            if (drag.current.moved) setDx(d)
          }}
          onPointerUp={pointerUp}
          onPointerCancel={() => {
            drag.current = null
            setDx(0)
          }}
        >
          <span className="fc-face fc-front">
            <small>
              {ansFirst ? 'Which term is this?' : c.kind === 'term' ? 'What is…' : 'Question'} <em className="fc-box">{boxLabel}</em>
            </small>
            {front}
            <i>Tap to flip · swipe to grade</i>
          </span>
          <span className="fc-face fc-back md">
            <small>{ansFirst ? 'Answer' : 'Answer'}</small>
            {back}
          </span>
        </div>
      </div>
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
      <p className="muted center">
        Space flips the card.{lastGrade.current && (
          <>
            {' '}
            <button className="linkish" onClick={undo}>
              Undo last (Z)
            </button>
          </>
        )}
      </p>
    </div>
  )
}
