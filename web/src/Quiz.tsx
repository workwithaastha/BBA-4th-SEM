import { useState } from 'react'
import { sfx } from './audio'
import type { Mcq } from './content'

const shuffle = <T,>(a: T[]) => {
  const b = [...a]
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[b[i], b[j]] = [b[j], b[i]]
  }
  return b
}

type Run = { list: Mcq[]; i: number; picked: number | null; score: number; done: boolean }

export default function Quiz({ mcqs, locked = false, onDone }: { mcqs: Mcq[]; locked?: boolean; onDone?: (unit: number, score: number, total: number) => void }) {
  const units = [...new Set(mcqs.map((m) => m.unit))].sort()
  const [unit, setUnit] = useState(0) // 0 = all units
  const [order, setOrder] = useState(false)
  const [run, setRun] = useState<Run | null>(null)

  const start = () => {
    const base = unit && !locked ? mcqs.filter((m) => m.unit === unit) : mcqs
    setRun({ list: order ? shuffle(base) : base, i: 0, picked: null, score: 0, done: false })
  }

  if (!run) {
    const count = unit && !locked ? mcqs.filter((m) => m.unit === unit).length : mcqs.length
    return (
      <div className="quiz-setup">
        <h2>{locked ? `${count} practice questions` : 'Practice MCQs'}</h2>
        <p className="muted">
          {locked ? 'Answer one question at a time.' : 'Choose a unit, then answer one question at a time.'} You get the explanation after each answer.
        </p>
        {!locked && (
        <div className="chips">
          <button className={unit === 0 ? 'chip on' : 'chip'} onClick={() => setUnit(0)}>
            All units
          </button>
          {units.map((u) => (
            <button key={u} className={unit === u ? 'chip on' : 'chip'} onClick={() => setUnit(u)}>
              Unit {u}
            </button>
          ))}
        </div>
        )}
        <label className="check">
          <input type="checkbox" checked={order} onChange={(e) => setOrder(e.target.checked)} /> Shuffle questions
        </label>
        <button className="primary" onClick={start}>
          Start quiz ({count} questions)
        </button>
      </div>
    )
  }

  if (run.done) {
    const pct = Math.round((run.score / run.list.length) * 100)
    return (
      <div className="quiz-setup">
        <h2>{pct >= 80 ? 'Superb! 🎉' : pct >= 50 ? 'Good job! 👍' : 'Keep practising 💪'}</h2>
        <p className="score">
          {run.score} / {run.list.length} <span>({pct}%)</span>
        </p>
        <div className="row">
          <button className="primary" onClick={start}>
            Try again
          </button>
          <button className="ghost" onClick={() => setRun(null)}>
            Change unit
          </button>
        </div>
      </div>
    )
  }

  const q = run.list[run.i]
  const answered = run.picked !== null
  const pick = (n: number) => {
    if (answered) return
    if (n === q.answer) sfx.correct()
    else sfx.wrong()
    setRun({ ...run, picked: n, score: run.score + (n === q.answer ? 1 : 0) })
  }
  const next = () => {
    if (run.i + 1 >= run.list.length) {
      onDone?.(locked || !unit ? (locked ? run.list[0].unit : 0) : unit, run.score, run.list.length)
      setRun({ ...run, done: true })
    }
    else setRun({ ...run, i: run.i + 1, picked: null })
  }

  return (
    <div className="quiz">
      <div className="progress" aria-hidden>
        <span style={{ width: `${(run.i / run.list.length) * 100}%` }} />
      </div>
      <p className="muted">
        Question {run.i + 1} of {run.list.length} · Unit {q.unit} · Score {run.score}
      </p>
      <h3 className="q">{q.question}</h3>
      <div className="opts">
        {q.options.map((o, n) => {
          const cls = !answered ? 'opt' : n === q.answer ? 'opt right' : n === run.picked ? 'opt wrong' : 'opt dim'
          return (
            <button key={n} className={cls} onClick={() => pick(n)} disabled={answered}>
              <b>{String.fromCharCode(65 + n)}</b> {o}
            </button>
          )
        })}
      </div>
      {answered && (
        <div className={run.picked === q.answer ? 'explain ok' : 'explain bad'}>
          <b>{run.picked === q.answer ? 'Correct! ' : `Not quite. Answer: ${String.fromCharCode(65 + q.answer)}. `}</b>
          {q.explanation}
        </div>
      )}
      <div className="row">
        <button className="ghost" onClick={() => setRun(null)}>
          Quit
        </button>
        {answered && (
          <button className="primary" onClick={next}>
            {run.i + 1 >= run.list.length ? 'See score' : 'Next →'}
          </button>
        )}
      </div>
    </div>
  )
}
