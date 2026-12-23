import { useCallback, useEffect, useRef, useState } from 'react'
import { sfx } from './audio'
import Icon from './Icon'
import type { Mcq } from './content'
import { getBm, logQuiz, toggleBm } from './store'
import { praise } from './toast'

const shuffle = <T,>(a: T[]) => {
  const b = [...a]
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[b[i], b[j]] = [b[j], b[i]]
  }
  return b
}
const L = (n: number) => String.fromCharCode(65 + n)
const mmss = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`

type Mode = 'practice' | 'exam'
type Run = { list: Mcq[]; ans: (number | null)[]; seen: boolean[]; i: number; mode: Mode; submitted: boolean; limit: number; used: number }
type Filter = 'all' | 'wrong' | 'skipped' | 'right' | 'marked'

type Props = {
  slug: string
  mcqs: Mcq[]
  /** Fixed to one unit: hide the unit picker. */
  locked?: boolean
  /** Message shown when there are no questions (e.g. an empty bookmarks list). */
  empty?: string
  /** Called when a bookmark is added or removed. */
  onBookmark?: () => void
  onDone?: (unit: number, score: number, total: number) => void
}

export default function Quiz({ slug, mcqs, locked = false, empty, onBookmark, onDone }: Props) {
  const units = [...new Set(mcqs.map((m) => m.unit))].sort()
  const [unit, setUnit] = useState(0) // 0 = all units
  const [count, setCount] = useState(0) // 0 = all
  const [mode, setMode] = useState<Mode>('practice')
  const [timed, setTimed] = useState(false)
  const [shuf, setShuf] = useState(false)
  const [run, setRun] = useState<Run | null>(null)
  const [bm, setBm] = useState<number[]>(() => getBm(slug))
  const [confirm, setConfirm] = useState(false)
  const [filter, setFilter] = useState<Filter>('all')
  const [pal, setPal] = useState(false)
  const streak = useRef(0)
  const runRef = useRef(run)
  runRef.current = run

  const pool = unit && !locked ? mcqs.filter((m) => m.unit === unit) : mcqs
  const take = count && count < pool.length ? count : pool.length

  const begin = (list: Mcq[], m: Mode, limitMin: boolean) =>
    setRun({ list, ans: list.map(() => null), seen: list.map((_, i) => i === 0), i: 0, mode: m, submitted: false, limit: m === 'exam' && limitMin ? list.length * 60 : 0, used: 0 })
  const start = () => {
    const base = shuf || count ? shuffle(pool) : pool
    setConfirm(false)
    setFilter('all')
    streak.current = 0
    begin(base.slice(0, take), mode, timed)
  }

  const submit = useCallback(() => {
    const r = runRef.current
    if (!r || r.submitted) return
    const score = r.list.reduce((n, q, k) => n + (r.ans[k] === q.answer ? 1 : 0), 0)
    const u = locked ? r.list[0].unit : unit
    logQuiz(slug, u, r.list, r.ans)
    onDone?.(u, score, r.list.length)
    sfx.chime()
    setConfirm(false)
    setRun({ ...r, submitted: true })
  }, [locked, onDone, unit, slug])

  // exam timer
  useEffect(() => {
    if (!run || run.submitted) return
    const id = setInterval(() => {
      const r = runRef.current
      if (!r || r.submitted) return
      const used = r.used + 1
      if (r.limit && used >= r.limit) {
        setRun({ ...r, used })
        submit()
      } else setRun({ ...r, used })
    }, 1000)
    return () => clearInterval(id)
  }, [run?.submitted, !!run, submit]) // eslint-disable-line react-hooks/exhaustive-deps

  const go = (to: number) =>
    setRun((r) => {
      if (!r || to < 0 || to >= r.list.length) return r
      const seen = [...r.seen]
      seen[to] = true
      return { ...r, i: to, seen }
    })
  const pick = (n: number) =>
    setRun((r) => {
      if (!r || r.submitted) return r
      if (r.mode === 'practice' && r.ans[r.i] !== null) return r
      const ans = [...r.ans]
      ans[r.i] = n
      if (r.mode === 'practice') {
        const ok = n === r.list[r.i].answer
        ;(ok ? sfx.correct : sfx.wrong)()
        streak.current = ok ? streak.current + 1 : 0
        if (ok && [3, 5, 8, 12, 20].includes(streak.current)) praise.streak(streak.current)
      }
      else sfx.tick()
      return { ...r, ans }
    })
  /** Switch mode mid-quiz. Answers already given are kept; practice reveals them, exam hides them again. */
  const switchMode = (next: Mode) =>
    setRun((r) => {
      if (!r || r.submitted || r.mode === next) return r
      sfx.pop()
      return { ...r, mode: next, limit: next === 'practice' ? 0 : r.limit }
    })
  const clear = () =>
    setRun((r) => {
      if (!r || r.mode !== 'exam') return r
      const ans = [...r.ans]
      ans[r.i] = null
      return { ...r, ans }
    })
  const mark = (id: number) => {
    sfx.pop()
    setBm(toggleBm(slug, id))
    onBookmark?.()
  }

  // keyboard: A-D / 1-4 pick, arrows move, B bookmark
  useEffect(() => {
    if (!run || run.submitted) return
    const h = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return
      const k = e.key.toLowerCase()
      const q = run.list[run.i]
      if (['a', 'b', 'c', 'd', '1', '2', '3', '4'].includes(k)) pick(/\d/.test(k) ? Number(k) - 1 : k.charCodeAt(0) - 97)
      else if (k === 'm') mark(q.id)
      else if (k === 'arrowright') go(run.i + 1)
      else if (k === 'arrowleft') go(run.i - 1)
    }
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }) // eslint-disable-line react-hooks/exhaustive-deps

  /* ---------- setup ---------- */
  if (!run) {
    if (pool.length === 0)
      return (
        <div className="quiz-setup">
          <h2>Nothing here yet</h2>
          <p className="muted">{empty ?? 'No questions.'}</p>
        </div>
      )
    const sizes = [10, 25, 50].filter((n) => n < pool.length)
    return (
      <div className="quiz-setup qz-setup">
        <h2>{locked ? 'Unit MCQs' : 'Test setup'}</h2>
        <p className="muted">
          {pool.length} questions available. Bookmark any question with the star and find it again under <b>Saved</b>.
        </p>

        <div className="qz-modes">
          <button className={mode === 'practice' ? 'qz-mode on' : 'qz-mode'} onClick={() => setMode('practice')}>
            <b className="i-row"><Icon name="book" size={18} /> Practice</b>
            <small>See the answer and explanation right after each question.</small>
          </button>
          <button className={mode === 'exam' ? 'qz-mode on' : 'qz-mode'} onClick={() => setMode('exam')}>
            <b className="i-row"><Icon name="note" size={18} /> Exam</b>
            <small>Answers stay hidden. Change answers, mark for review, submit at the end.</small>
          </button>
        </div>

        {!locked && units.length > 1 && (
          <>
            <p className="qz-lbl">Unit</p>
            <div className="chips qz-chips">
              <button className={unit === 0 ? 'chip on' : 'chip'} onClick={() => setUnit(0)}>
                All units
              </button>
              {units.map((u) => (
                <button key={u} className={unit === u ? 'chip on' : 'chip'} onClick={() => setUnit(u)}>
                  Unit {u}
                </button>
              ))}
            </div>
          </>
        )}
        {sizes.length > 0 && (
          <>
            <p className="qz-lbl">Number of questions</p>
            <div className="chips qz-chips">
              {[...sizes, 0].map((n) => (
                <button key={n} className={count === n ? 'chip on' : 'chip'} onClick={() => setCount(n)}>
                  {n === 0 ? `All (${pool.length})` : n}
                </button>
              ))}
            </div>
          </>
        )}
        <div className="qz-checks">
          <label className="check">
            <input type="checkbox" checked={shuf || count > 0} disabled={count > 0} onChange={(e) => setShuf(e.target.checked)} /> Shuffle questions
          </label>
          {mode === 'exam' && (
            <label className="check">
              <input type="checkbox" checked={timed} onChange={(e) => setTimed(e.target.checked)} /> Timer (1 min per question)
            </label>
          )}
        </div>
        <button className="primary" onClick={start}>
          Start {mode === 'exam' ? 'exam' : 'practice'} ({take} questions)
        </button>
        <p className="muted qz-keys">Keys: A-D choose · ← → move · M bookmark</p>
      </div>
    )
  }

  const { list, ans, seen, i, mode: m } = run
  const correctN = list.reduce((n, q, k) => n + (ans[k] === q.answer ? 1 : 0), 0)
  const answeredN = ans.filter((a) => a !== null).length
  const markedN = list.filter((q) => bm.includes(q.id)).length
  const left = run.limit ? Math.max(0, run.limit - run.used) : null

  /* ---------- result ---------- */
  if (run.submitted) {
    const pct = Math.round((correctN / list.length) * 100)
    const wrongN = list.reduce((n, q, k) => n + (ans[k] !== null && ans[k] !== q.answer ? 1 : 0), 0)
    const skipN = list.length - answeredN
    const rows = list
      .map((q, k) => ({ q, k }))
      .filter(({ q, k }) =>
        filter === 'all' ? true : filter === 'wrong' ? ans[k] !== null && ans[k] !== q.answer : filter === 'skipped' ? ans[k] === null : filter === 'right' ? ans[k] === q.answer : bm.includes(q.id),
      )
    const redo = list.filter((q, k) => ans[k] !== q.answer)
    return (
      <div className="qz-result">
        <div className="quiz-setup">
          <h2>{pct >= 80 ? 'Superb!' : pct >= 50 ? 'Good job!' : 'Keep practising'}</h2>
          <p className="score">
            {correctN} / {list.length} <span>({pct}%)</span>
          </p>
          <div className="qz-stats">
            <span className="s ok"><Icon name="check" size={16} /> {correctN} correct</span>
            <span className="s bad"><Icon name="cross" size={16} /> {wrongN} wrong</span>
            <span className="s skip"><Icon name="skip" size={16} /> {skipN} not answered</span>
            <span className="s"><Icon name="clock" size={16} /> {mmss(run.used)}</span>
          </div>
          <div className="row">
            <button className="primary" onClick={start}>
              Try again
            </button>
            {redo.length > 0 && (
              <button className="ghost" onClick={() => begin(redo, m, false)}>
                Redo {redo.length} missed
              </button>
            )}
            <button className="ghost" onClick={() => setRun(null)}>
              Change setup
            </button>
          </div>
        </div>

        <h3 className="sec">Review answers</h3>
        <div className="chips qz-chips">
          {(
            [
              ['all', `All (${list.length})`],
              ['wrong', `Wrong (${wrongN})`],
              ['skipped', `Not answered (${skipN})`],
              ['right', `Correct (${correctN})`],
              ['marked', `Bookmarked (${markedN})`],
            ] as [Filter, string][]
          ).map(([f, t]) => (
            <button key={f} className={filter === f ? 'chip on' : 'chip'} onClick={() => setFilter(f)}>
              {t}
            </button>
          ))}
        </div>
        {rows.length === 0 && <p className="muted">Nothing in this list.</p>}
        {rows.map(({ q, k }) => (
          <article key={q.id} className="qz-rev">
            <header>
              <b>
                Q{k + 1} · Unit {q.unit}
              </b>
              <span className={ans[k] === q.answer ? 'tag ok' : ans[k] === null ? 'tag skip' : 'tag bad'}>
                {ans[k] === q.answer ? 'Correct' : ans[k] === null ? 'Not answered' : 'Wrong'}
              </span>
              <button className={bm.includes(q.id) ? 'star on' : 'star'} onClick={() => mark(q.id)} aria-label="Bookmark question" title="Bookmark">
                <Icon name="star" size={18} />
              </button>
            </header>
            <p className="q">{q.question}</p>
            <div className="opts">
              {q.options.map((o, n) => (
                <div key={n} className={n === q.answer ? 'opt right' : n === ans[k] ? 'opt wrong' : 'opt dim'}>
                  <b>{L(n)}</b> {o}
                  {n === q.answer && <em> ✓ correct</em>}
                  {n === ans[k] && n !== q.answer && <em> your answer</em>}
                </div>
              ))}
            </div>
            <div className="explain ok">{q.explanation}</div>
          </article>
        ))}
      </div>
    )
  }

  /* ---------- question screen ---------- */
  const q = list[i]
  const picked = ans[i]
  const reveal = m === 'practice' && picked !== null
  const status = (k: number) => (k === i ? 'cur' : ans[k] !== null ? 'ans' : seen[k] ? 'seen' : 'new')
  const last = i + 1 >= list.length

  return (
    <div className="qz">
      <div className="qz-bar">
        <div className="qz-switch" role="group" aria-label="Quiz mode">
          <button className={m === 'practice' ? 'on' : ''} aria-pressed={m === 'practice'} onClick={() => switchMode('practice')} title="Show the answer right after each question">
            <Icon name="book" size={16} /> Practice
          </button>
          <button className={m === 'exam' ? 'on' : ''} aria-pressed={m === 'exam'} onClick={() => switchMode('exam')} title="Hide answers until you submit">
            <Icon name="note" size={16} /> Exam
          </button>
        </div>
        <span className="qz-pill">
          Question {i + 1} / {list.length}
        </span>
        <span className="qz-pill muted-pill">Unit {q.unit}</span>
        {left !== null && <span className={left < 60 ? 'qz-pill time low' : 'qz-pill time'}><Icon name="clock" size={14} /> {mmss(left)}</span>}
        {m === 'practice' && <span className="qz-pill">Score {correctN}</span>}
        <button className="qz-palbtn ghost" onClick={() => setPal((p) => !p)}>
          <Icon name="grid" size={16} /> Questions
        </button>
      </div>

      <div className="qz-grid">
        <section className="qz-main">
          <div className="progress" aria-hidden>
            <span style={{ width: `${(answeredN / list.length) * 100}%` }} />
          </div>
          <div className="qz-qhead">
            <h3 className="q">{q.question}</h3>
            <button className={bm.includes(q.id) ? 'star big on' : 'star big'} onClick={() => mark(q.id)} aria-label="Bookmark question" title="Bookmark (M)">
              <Icon name="star" size={18} />
            </button>
          </div>
          <div className="opts">
            {q.options.map((o, n) => {
              const cls = reveal ? (n === q.answer ? 'opt right' : n === picked ? 'opt wrong' : 'opt dim') : n === picked ? 'opt chosen' : 'opt'
              return (
                <button key={n} className={cls} onClick={() => pick(n)} disabled={reveal}>
                  <b>{L(n)}</b> {o}
                </button>
              )
            })}
          </div>
          {reveal && (
            <div className={picked === q.answer ? 'explain ok' : 'explain bad'}>
              <b>{picked === q.answer ? 'Correct! ' : `Not quite. Answer: ${L(q.answer)}. `}</b>
              {q.explanation}
            </div>
          )}

          <div className="qz-actions">
            <button className="ghost" disabled={i === 0} onClick={() => go(i - 1)}>
              ← Previous
            </button>
            {m === 'exam' && (
              <button className="ghost" disabled={picked === null} onClick={clear}>
                Clear
              </button>
            )}
            {!last ? (
              <button className="primary" onClick={() => go(i + 1)}>
                {m === 'exam' ? 'Save & next →' : 'Next →'}
              </button>
            ) : (
              <button className="primary" onClick={() => (m === 'exam' ? setConfirm(true) : submit())}>
                {m === 'exam' ? 'Finish & submit' : 'See score'}
              </button>
            )}
          </div>
        </section>

        <aside className={pal ? 'qz-pal open' : 'qz-pal'} aria-label="Question palette">
          <h4>Question palette</h4>
          <div className="qz-nums">
            {list.map((qq, k) => (
              <button key={qq.id} className={`n ${status(k)}${bm.includes(qq.id) ? ' bm' : ''}`} onClick={() => { go(k); setPal(false) }} aria-label={`Question ${k + 1}`}>
                {k + 1}
              </button>
            ))}
          </div>
          <ul className="qz-legend">
            <li>
              <i className="n ans" /> Answered <b>{answeredN}</b>
            </li>
            <li>
              <i className="n seen" /> Not answered <b>{list.filter((_, k) => ans[k] === null && seen[k]).length}</b>
            </li>
            <li>
              <i className="n new" /> Not visited <b>{list.filter((_, k) => !seen[k]).length}</b>
            </li>
            <li>
              <i className="n bm" /> Bookmarked <b>{markedN}</b>
            </li>
          </ul>
          <button className="primary wide" onClick={() => (m === 'exam' ? setConfirm(true) : submit())}>
            Submit {m === 'exam' ? 'test' : 'now'}
          </button>
          <button className="ghost wide" onClick={() => setRun(null)}>
            Quit
          </button>
        </aside>
      </div>

      {confirm && (
        <div className="qz-modal" role="dialog" aria-modal>
          <div className="box">
            <h3>Submit your test?</h3>
            <p>
              Answered <b>{answeredN}</b> of {list.length}.{' '}
              {list.length - answeredN > 0 ? <span className="warn">{list.length - answeredN} not answered.</span> : 'All answered.'}
              {markedN > 0 && <> {markedN} bookmarked.</>}
            </p>
            <div className="row">
              <button className="ghost" onClick={() => setConfirm(false)}>
                Keep going
              </button>
              <button className="primary" onClick={submit}>
                Submit
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
