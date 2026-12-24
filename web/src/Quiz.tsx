import { useCallback, useEffect, useRef, useState } from 'react'
import { sfx } from './audio'
import Icon from './Icon'
import type { Mcq } from './content'
import { getBm, getHist, getSetBest, learnedStats, logQuiz, saveSetBest, toggleBm, weakIds } from './store'
import { praise } from './toast'

/** Fixed practice sets of about 20 questions. Every set has questions from every unit, and the sets never change. */
const SET_SIZE = 20
function makeSets(mcqs: Mcq[]): Mcq[][] {
  const n = Math.max(1, Math.round(mcqs.length / SET_SIZE))
  if (n < 2) return []
  const sets: Mcq[][] = Array.from({ length: n }, () => [])
  const sorted = [...mcqs].sort((a, b) => a.unit - b.unit || a.id - b.id)
  sorted.forEach((q, i) => sets[i % n].push(q))
  return sets.map((l) => l.sort((a, b) => a.unit - b.unit || a.id - b.id))
}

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
type Run = { list: Mcq[]; ans: (number | null)[]; seen: boolean[]; i: number; mode: Mode; submitted: boolean; limit: number; used: number; setKey?: string; learnBefore?: number; learnAfter?: number; prevPct?: number | null }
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
  /** The all-units mock test: richer setup and past-exam history. */
  mock?: boolean
}

/** Round progress dial. */
function Ring({ pct, label, size = 104, tone }: { pct: number; label: string; size?: number; tone?: 'ok' | 'mid' | 'low' }) {
  const r = 42
  const c = 2 * Math.PI * r
  const t = tone ?? (pct >= 75 ? 'ok' : pct >= 40 ? 'mid' : 'low')
  return (
    <div className={`ring ${t}`} style={{ width: size, height: size }} role="img" aria-label={`${pct}% ${label}`}>
      <svg viewBox="0 0 100 100">
        <circle className="ring-bg" cx="50" cy="50" r={r} />
        {pct > 0 && <circle className="ring-fg" cx="50" cy="50" r={r} strokeDasharray={`${(c * Math.max(0, Math.min(100, pct))) / 100} ${c}`} transform="rotate(-90 50 50)" />}
      </svg>
      <b>{pct}%</b>
      <small>{label}</small>
    </div>
  )
}

export default function Quiz({ slug, mcqs, locked = false, empty, onBookmark, onDone, mock = false }: Props) {
  const units = [...new Set(mcqs.map((m) => m.unit))].sort()
  const [unit, setUnit] = useState(0) // 0 = all units
  const [count, setCount] = useState(0) // 0 = all
  const [mode, setMode] = useState<Mode>('exam')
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

  const begin = (list: Mcq[], m: Mode, limitMin: boolean, setKey?: string) =>
    setRun({ setKey, list, ans: list.map(() => null), seen: list.map((_, i) => i === 0), i: 0, mode: m, submitted: false, limit: m === 'exam' && limitMin ? list.length * 60 : 0, used: 0 })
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
    const ids = mcqs.map((m) => m.id)
    const learnBefore = learnedStats(slug, ids).pct
    const last = [...getHist()].reverse().find((a) => a.slug === slug && a.unit === u)
    const prevPct = last ? Math.round((last.score / last.total) * 100) : null
    logQuiz(slug, u, r.list, r.ans)
    if (r.setKey) saveSetBest(slug, r.setKey, Math.round((score / r.list.length) * 100))
    const learnAfter = learnedStats(slug, ids).pct
    onDone?.(u, score, r.list.length)
    // open the review on what she got wrong first
    const wrongNow = r.list.filter((q, k) => r.ans[k] !== null && r.ans[k] !== q.answer).length
    setFilter(wrongNow > 0 ? 'wrong' : r.ans.some((a) => a === null) ? 'skipped' : 'all')
    sfx.chime()
    setConfirm(false)
    setRun({ ...r, submitted: true, learnBefore, learnAfter, prevPct })
  }, [locked, onDone, unit, slug, mcqs])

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
      else if ((k === 'enter' || k === ' ') && run.mode === 'practice' && run.ans[run.i] !== null && !(e.target as HTMLElement).closest('button,input,select,textarea,a')) {
        e.preventDefault()
        if (run.i + 1 < run.list.length) go(run.i + 1)
        else submit()
      } else if (k === 'm') mark(q.id)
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
    const L0 = learnedStats(slug, mcqs.map((m) => m.id))
    const weak = weakIds(slug)
    const weakList = mcqs.filter((m) => weak.includes(m.id))
    const sets = makeSets(mcqs)
    const setBest = getSetBest(slug)
    const scopeUnit = locked ? mcqs[0]?.unit ?? 0 : 0
    const past = getHist()
      .filter((a) => a.slug === slug && a.unit === scopeUnit)
      .slice(-5)
      .reverse()
    const presets = [
      { n: 10, t: 'Quick check', d: 'About 10 minutes' },
      { n: 25, t: 'Half test', d: 'About 25 minutes' },
      { n: 50, t: 'Full test', d: 'About 50 minutes' },
      { n: 0, t: 'Everything', d: `All ${pool.length} questions` },
    ].filter((x) => x.n === 0 || x.n < pool.length)
    return (
      <div className={mock ? 'quiz-setup qz-setup qz-mockup' : 'quiz-setup qz-setup'}>
        <div className="qz-hero">
          <Ring pct={L0.pct} label="learned" size={mock ? 124 : 104} />
          <div className="qz-hero-t">
            <h2>{mock ? 'Your progress' : locked ? 'Unit MCQs' : 'Test setup'}</h2>
            <p className="muted">
              {mock ? 'Questions from every unit, like the real paper. ' : ''}
              {pool.length} questions available. Star a question to find it again under <b>Saved</b>.
            </p>
            <div className="qz-learn">
              <span className="s ok">
                <Icon name="check" size={15} /> {L0.ok} learned
              </span>
              <span className="s bad">
                <Icon name="redo" size={15} /> {L0.weak} to solve again
              </span>
              <span className="s">
                <Icon name="layers" size={15} /> {L0.fresh} not tried
              </span>
            </div>
          </div>
        </div>

        {weakList.length > 0 && (
          <button className="qz-weak" onClick={() => { streak.current = 0; setFilter('all'); begin(shuffle(weakList), 'practice', false) }}>
            <Icon name="redo" size={22} />
            <span>
              <b>Solve your {weakList.length} weak question{weakList.length === 1 ? '' : 's'} again</b>
              <small>These are questions you got wrong last time. Practice mode shows each answer at once.</small>
            </span>
            <i>Start</i>
          </button>
        )}

        <p className="qz-lbl">How do you want to take it?</p>
        <div className="qz-modes">
          <button className={mode === 'exam' ? 'qz-mode on' : 'qz-mode'} onClick={() => setMode('exam')}>
            <b className="i-row"><Icon name="note" size={18} /> Exam</b>
            <small>Answers stay hidden. Change answers, mark for review, submit at the end.</small>
          </button>
          <button className={mode === 'practice' ? 'qz-mode on' : 'qz-mode'} onClick={() => setMode('practice')}>
            <b className="i-row"><Icon name="book" size={18} /> Practice</b>
            <small>See the answer and explanation right after each question.</small>
          </button>
        </div>

        {!locked && units.length > 1 && (
          <>
            <p className="qz-lbl">Which units</p>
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
            <p className="qz-lbl">How many questions</p>
            {mock ? (
              <div className="qz-presets">
                {presets.map((x) => (
                  <button key={x.n} className={count === x.n ? 'preset on' : 'preset'} onClick={() => setCount(x.n)}>
                    <b>{x.n === 0 ? pool.length : x.n}</b>
                    <span>{x.t}</span>
                    <small>{x.d}</small>
                  </button>
                ))}
              </div>
            ) : (
              <div className="chips qz-chips">
                {[...sizes, 0].map((n) => (
                  <button key={n} className={count === n ? 'chip on' : 'chip'} onClick={() => setCount(n)}>
                    {n === 0 ? `All (${pool.length})` : n}
                  </button>
                ))}
              </div>
            )}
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
        <button className="primary qz-go" onClick={start}>
          Start {mode === 'exam' ? 'exam' : 'practice'} ({take} questions)
        </button>
        <p className="muted qz-keys">Keys: A-D choose · ← → move · M bookmark</p>

        {sets.length > 0 && (
          <div className="qz-sets">
            <h3>Practice sets</h3>
            <p className="muted">Fixed sets of about {SET_SIZE} questions{locked ? ' from this unit' : ', each with questions from every unit'}. Finish them all, then beat your best score.</p>
            <div className="qz-set-grid">
              {sets.map((l, i) => {
                const key = `${locked ? 'u' + (l[0]?.unit ?? 0) : 'm'}${i + 1}`
                const best = setBest[key]
                return (
                  <button key={key} className={best != null ? (best >= 80 ? 'qz-set done' : 'qz-set tried') : 'qz-set'} onClick={() => { streak.current = 0; setFilter('all'); begin(l, mode, timed, key) }}>
                    <b>Set {i + 1}</b>
                    <span>{l.length} questions</span>
                    <small>{best != null ? `Best ${best}%` : 'Not tried yet'}</small>
                    <i className="pbar" aria-hidden><span style={{ width: `${best ?? 0}%` }} /></i>
                  </button>
                )
              })}
            </div>
          </div>
        )}

        {past.length > 0 && (
          <div className="qz-past">
            <h3>{mock ? 'Your past mock tests' : 'Your past attempts'}</h3>
            <ol>
              {past.map((a) => {
                const pc = Math.round((a.score / a.total) * 100)
                return (
                  <li key={a.t}>
                    <span>{new Date(a.t).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}</span>
                    <div className="pbar" role="img" aria-label={`${pc}%`}>
                      <span style={{ width: `${pc}%` }} />
                    </div>
                    <b>
                      {pc}% <small>({a.score}/{a.total})</small>
                    </b>
                  </li>
                )
              })}
            </ol>
          </div>
        )}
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
    const grade = pct >= 90 ? 'A+' : pct >= 80 ? 'A' : pct >= 70 ? 'B' : pct >= 55 ? 'C' : pct >= 40 ? 'D' : 'E'
    const gcls = pct >= 80 ? 'ok' : pct >= 50 ? 'mid' : 'low'
    const avg = answeredN ? Math.round(run.used / answeredN) : 0
    const byUnit = [...new Set(list.map((q) => q.unit))]
      .sort((a, b) => a - b)
      .map((u) => {
        const ks = list.map((q, k) => ({ q, k })).filter((x) => x.q.unit === u)
        const right = ks.filter((x) => ans[x.k] === x.q.answer).length
        return { u, right, total: ks.length, pct: Math.round((right / ks.length) * 100) }
      })
    const jumpTo = (k: number) => {
      setFilter('all')
      setTimeout(() => document.getElementById(`qrev-${k}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 60)
    }
    return (
      <div className="qz-result">
        <div className={`quiz-setup qz-score qz-grade-${gcls}`}>
          {pct >= 80 && (
            <div className="qz-confetti" aria-hidden>
              {Array.from({ length: 26 }, (_, n) => (
                <i key={n} style={{ left: `${(n * 37) % 100}%`, animationDelay: `${(n % 9) * 0.12}s`, background: ['#fbbf24', '#f472b6', '#5eead4', '#a78bfa', '#4ade80'][n % 5] }} />
              ))}
            </div>
          )}
          <div className="qz-hero">
            <Ring pct={pct} label="this test" size={132} />
            <div className="qz-hero-t">
              <h2>{pct >= 80 ? 'Superb work!' : pct >= 50 ? 'Good job, keep going' : 'Not there yet, and that is fine'}</h2>
              <p className="score">
                {correctN} / {list.length} <span>({pct}%)</span> <em className={`qz-grade ${gcls}`}>Grade {grade}</em>
              </p>
              <div className="qz-tiles">
                <div className="t ok"><Icon name="check" size={18} /><b>{correctN}</b><span>correct</span></div>
                <div className="t bad"><Icon name="cross" size={18} /><b>{wrongN}</b><span>wrong</span></div>
                <div className="t skip"><Icon name="skip" size={18} /><b>{skipN}</b><span>not answered</span></div>
                <div className="t"><Icon name="clock" size={18} /><b>{mmss(run.used)}</b><span>{avg ? `${avg}s per answer` : 'time'}</span></div>
              </div>
              {run.prevPct != null && (
                <p className={pct >= run.prevPct ? 'qz-delta up' : 'qz-delta down'}>
                  {pct === run.prevPct ? 'Same as your last attempt' : `${pct > run.prevPct ? '+' : ''}${pct - run.prevPct}% compared with your last attempt (${run.prevPct}%)`}
                </p>
              )}
            </div>
          </div>

          <div className={list.length > 60 ? 'qz-map dense' : 'qz-map'} role="group" aria-label="Result of every question">
            <small>Tap a square to see that question</small>
            <div>
              {list.map((q, k) => (
                <button key={q.id} className={ans[k] === q.answer ? 'ok' : ans[k] === null ? 'skip' : 'bad'} onClick={() => jumpTo(k)} aria-label={`Question ${k + 1}: ${ans[k] === q.answer ? 'correct' : ans[k] === null ? 'not answered' : 'wrong'}`}>
                  {k + 1}
                </button>
              ))}
            </div>
          </div>

          {byUnit.length > 1 && (
            <div className="qz-units">
              <small>By unit</small>
              {byUnit.map((x) => (
                <div key={x.u} className="u">
                  <span>Unit {x.u}</span>
                  <span className={`pb ${x.pct >= 80 ? 'ok' : x.pct >= 50 ? 'mid' : 'low'}`}>
                    <i style={{ width: `${x.pct}%` }} />
                  </span>
                  <b>
                    {x.right}/{x.total}
                  </b>
                </div>
              ))}
              {byUnit.length > 1 && <p className="muted">Weakest: Unit {[...byUnit].sort((a, b) => a.pct - b.pct)[0].u} ({[...byUnit].sort((a, b) => a.pct - b.pct)[0].pct}%). Read its notes again.</p>}
            </div>
          )}

          <div className="qz-learned">
            <div>
              <small>How much you have learned from this question set</small>
              <b>{run.learnAfter ?? 0}%</b>
              {run.learnBefore != null && run.learnAfter != null && run.learnAfter !== run.learnBefore && (
                <em className={run.learnAfter > run.learnBefore ? 'up' : 'down'}>
                  {run.learnAfter > run.learnBefore ? '+' : ''}
                  {run.learnAfter - run.learnBefore}% since before this test
                </em>
              )}
            </div>
            <div className="pbar big" role="img" aria-label={`${run.learnAfter ?? 0}% learned`}>
              <span style={{ width: `${run.learnAfter ?? 0}%` }} />
            </div>
            <small className="muted">A question counts as learned when your latest answer to it was right.</small>
          </div>

          {redo.length > 0 ? (
            <div className="qz-redo">
              <h3>
                <Icon name="warn" size={20} /> {redo.length} question{redo.length === 1 ? '' : 's'} to solve again
              </h3>
              <p>
                {wrongN > 0 && <>You answered <b>{wrongN}</b> wrong. </>}
                {skipN > 0 && <>You left <b>{skipN}</b> unanswered. </>}
                These are the questions you still have to learn. Solve them again now, with the answer shown after each one.
              </p>
              <ol className="qz-redo-list">
                {list
                  .map((q, k) => ({ q, k }))
                  .filter(({ q, k }) => ans[k] !== q.answer)
                  .map(({ q, k }) => (
                    <li key={q.id}>
                      <span className="q">{q.question}</span>
                      <span className="a">
                        {ans[k] === null ? 'Not answered' : `You chose ${L(ans[k] as number)}`} · Correct: <b>{L(q.answer)}. {q.options[q.answer]}</b>
                      </span>
                    </li>
                  ))}
              </ol>
              <div className="row">
                <button className="primary" onClick={() => { streak.current = 0; setFilter('all'); begin(redo, 'practice', false) }}>
                  Solve these {redo.length} again
                </button>
              </div>
            </div>
          ) : (
            <div className="qz-redo clean">
              <h3>
                <Icon name="trophy" size={20} /> Every question right
              </h3>
              <p>Nothing to solve again. Try a longer test or another unit.</p>
            </div>
          )}

          <div className="row">
            <button className="ghost" onClick={start}>
              Take it again
            </button>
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
          <article key={q.id} id={`qrev-${k}`} className="qz-rev">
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
  // how many right answers in a row she has just given (practice mode)
  let row = 0
  for (let k = list.length - 1; k >= 0; k--) {
    if (ans[k] === null) continue
    if (ans[k] === list[k].answer) row++
    else break
  }
  const segs = list.length <= 60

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
        {m === 'practice' && row >= 2 && (
          <span className="qz-pill streak">
            <Icon name="flame" size={14} /> {row} in a row
          </span>
        )}
        <button className="qz-palbtn ghost" onClick={() => setPal((p) => !p)}>
          <Icon name="grid" size={16} /> Questions
        </button>
      </div>

      <div className="qz-grid">
        <section className="qz-main qz-card">
          {segs ? (
            <div className="qz-seg" role="group" aria-label="Progress">
              {list.map((qq, k) => (
                <button
                  key={qq.id}
                  aria-label={`Question ${k + 1}`}
                  className={`${k === i ? 'cur ' : ''}${ans[k] === null ? '' : m === 'practice' ? (ans[k] === qq.answer ? 'right' : 'wrong') : 'ans'}`}
                  onClick={() => go(k)}
                />
              ))}
            </div>
          ) : (
            <div className="progress" aria-hidden>
              <span style={{ width: `${(answeredN / list.length) * 100}%` }} />
            </div>
          )}
          <div className="qz-qhead">
            <span className="qz-qn">{i + 1}</span>
            <h3 className="q" aria-level={2}>{q.question}</h3>
            <button className={bm.includes(q.id) ? 'star big on' : 'star big'} onClick={() => mark(q.id)} aria-label="Bookmark question" title="Bookmark (M)">
              <Icon name="star" size={18} />
            </button>
          </div>
          <div className="opts">
            {q.options.map((o, n) => {
              const cls = reveal ? (n === q.answer ? 'opt right' : n === picked ? 'opt wrong' : 'opt dim') : n === picked ? 'opt chosen' : 'opt'
              return (
                <button key={n} className={cls} onClick={() => pick(n)} disabled={reveal}>
                  <b>{L(n)}</b>
                  <span className="opt-t">{o}</span>
                  {reveal && n === q.answer && <Icon name="check" size={20} className="opt-ic" />}
                  {reveal && n === picked && n !== q.answer && <Icon name="cross" size={20} className="opt-ic" />}
                </button>
              )
            })}
          </div>
          {reveal && (
            <div className={picked === q.answer ? 'explain ok' : 'explain bad'}>
              <b className="ex-h">{picked === q.answer ? 'Correct!' : `Not quite. The answer is ${L(q.answer)}.`}</b>
              <span>{q.explanation}</span>
              {!last && <small className="ex-k">Press Enter for the next question</small>}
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
          <h4 aria-level={2}>Question palette</h4>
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
