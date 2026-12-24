import { cardsFor, roman, subjects } from './content'
import type { Last } from './store'
import { BADGES, getEarned, metrics } from './badges'
import { dayKey, getDays, getDone, getFc, getFocusMins, getHist, getSr, getStats, isDue, streakInfo } from './store'
import Icon, { Emblem } from './Icon'

const DAY = 86400000
const pct = (n: number, d: number) => (d ? Math.round((n / d) * 100) : 0)
const short = (t: string) => t.replace(/\s*\(.*\)$/, '')

function Bar({ value, label }: { value: number; label: string }) {
  return (
    <div className="pbar" role="img" aria-label={label} title={label}>
      <span style={{ width: `${Math.max(0, Math.min(100, value))}%` }} />
    </div>
  )
}

/** Study dashboard: streak, last two weeks, per-subject progress, weak spots and recent quiz scores. All from her own saved activity. */
export default function Progress({ onBack, onOpen }: { onBack: () => void; onOpen: (slug: string, from?: Last) => void }) {
  const st = streakInfo()
  const days = getDays()
  const fmin = getFocusMins()
  const hist = getHist()
  const now = Date.now()
  const last14 = Array.from({ length: 14 }, (_, k) => {
    const t = now - (13 - k) * DAY
    const key = dayKey(new Date(t))
    return { key, n: days[key] ?? 0, label: new Date(t).toLocaleDateString('en-GB', { timeZone: 'Asia/Kolkata', weekday: 'short' }).slice(0, 2), date: new Date(t).toLocaleDateString('en-GB', { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short' }) }
  })
  const earned = getEarned()
  const met = metrics()
  const earnedN = BADGES.filter((b) => earned[b.id]).length
  const peak = Math.max(1, ...last14.map((d) => d.n))
  const weekFocus = last14.slice(7).reduce((n, d) => n + (fmin[d.key] ?? 0), 0)

  const rows = subjects.map((s) => {
    const done = getDone(s.slug)
    const stats = getStats(s.slug)
    const right = Object.values(stats).reduce((n, x) => n + x.r, 0)
    const wrong = Object.values(stats).reduce((n, x) => n + x.w, 0)
    const seen = s.mcqs.filter((m) => stats[m.id]).length
    const cards = cardsFor(s)
    const fc = getFc(s.slug)
    const known = cards.filter((c) => fc[c.id] === 1).length
    const sr = getSr(s.slug)
    const due = cards.filter((c) => isDue(sr, c.id, fc[c.id])).length
    const units = s.units.map((u) => {
      const r = u.mcqs.reduce((n, m) => n + (stats[m.id]?.r ?? 0), 0)
      const w = u.mcqs.reduce((n, m) => n + (stats[m.id]?.w ?? 0), 0)
      return { u, r, w, acc: pct(r, r + w), tried: r + w }
    })
    const missed = s.mcqs
      .filter((m) => (stats[m.id]?.w ?? 0) > 0)
      .sort((a, b) => stats[b.id].w - stats[a.id].w)
      .slice(0, 3)
    return { s, done, right, wrong, seen, cards: cards.length, known, due, units, missed }
  })

  const totalUnits = rows.reduce((n, r) => n + r.s.units.length, 0)
  const doneUnits = rows.reduce((n, r) => n + r.done.length, 0)
  const right = rows.reduce((n, r) => n + r.right, 0)
  const wrong = rows.reduce((n, r) => n + r.wrong, 0)
  const weak = rows
    .flatMap((r) => r.units.filter((x) => x.tried >= 5 && x.acc < 70).map((x) => ({ s: r.s, ...x })))
    .sort((a, b) => a.acc - b.acc)
    .slice(0, 5)
  const recent = hist.slice(-10)
  const nothing = !st.total && !hist.length && !doneUnits

  return (
    <main className="subjects-page progress-page">
      <div className="blob b1" />
      <div className="blob b2" />
      <div className="wrap col">
        <button className="back" onClick={onBack}>
          ← All subjects
        </button>
        <h1>My progress</h1>
        <p className="lead">Everything here is saved on this device only.</p>

        {nothing && <p className="empty-note">Nothing to show yet. Open a unit, take a quiz or try some flashcards and your progress will appear here.</p>}

        <div className="stat-tiles">
          <div className="tile">
            <small className="i-row"><Icon name="flame" size={16} /> Study streak</small>
            <b>
              {st.cur} day{st.cur === 1 ? '' : 's'}
            </b>
            <span>Best {st.best} · {st.total} days studied</span>
          </div>
          <div className="tile">
            <small className="i-row"><Icon name="check" size={16} /> Units completed</small>
            <b>
              {doneUnits}/{totalUnits}
            </b>
            <span>{pct(doneUnits, totalUnits)}% of the syllabus</span>
          </div>
          <div className="tile">
            <small className="i-row"><Icon name="target" size={16} /> MCQ accuracy</small>
            <b>{right + wrong ? `${pct(right, right + wrong)}%` : '–'}</b>
            <span>
              {right} right · {wrong} wrong · {hist.length} quizzes
            </span>
          </div>
          <div className="tile">
            <small className="i-row"><Icon name="focus" size={16} /> Focus this week</small>
            <b>{weekFocus} min</b>
            <span>in focus mode</span>
          </div>
        </div>

        <h2 className="sec">
          Badges <span className="muted">{earnedN} of {BADGES.length}</span>
        </h2>
        <div className="badge-grid">
          {BADGES.map((b) => {
            const got = earned[b.id]
            const have = Math.min(b.n, met[b.m])
            return (
              <div key={b.id} className={got ? 'badge on' : 'badge'} title={got ? `Earned ${new Date(got).toLocaleDateString('en-GB')}` : `${have} of ${b.n}`}>
                <span className="badge-ic">
                  <Icon name={b.icon} size={22} />
                </span>
                <b>{b.title}</b>
                <small>{b.desc}</small>
                {!got && (
                  <span className="badge-bar" aria-hidden>
                    <i style={{ width: `${(have / b.n) * 100}%` }} />
                  </span>
                )}
              </div>
            )
          })}
        </div>

        <h2 className="sec">Last 14 days</h2>
        <div className="days" role="group" aria-label="Study activity in the last 14 days">
          {last14.map((d) => (
            <div key={d.key} className="day" title={`${d.date}: ${d.n} ${d.n === 1 ? 'activity' : 'activities'}`}>
              <span className="day-n">{d.n || ''}</span>
              <span className="day-bar">
                <i style={{ height: `${d.n ? Math.max(8, (d.n / peak) * 100) : 0}%` }} />
              </span>
              <span className="day-l">{d.label}</span>
            </div>
          ))}
        </div>
        <p className="muted">An activity is a unit you opened, a quiz you finished or a flashcard you graded.</p>

        {weak.length > 0 && (
          <>
            <h2 className="sec">Needs more practice</h2>
            <div className="weak-list">
              {weak.map((w) => (
                <button key={w.s.slug + w.u.no} className="weak" onClick={() => onOpen(w.s.slug, { slug: w.s.slug, no: w.u.no, tab: 'quiz' })}>
                  <span>
                    <Emblem slug={w.s.slug} size={20} /> {w.s.name} · Unit {roman(w.u.no)} · {short(w.u.title)}
                  </span>
                  <b>{w.acc}%</b>
                  <em>Practise →</em>
                </button>
              ))}
            </div>
          </>
        )}

        <h2 className="sec">Subjects</h2>
        <div className="prog-grid">
          {rows.map((r) => (
            <section key={r.s.slug} className="prog-card">
              <header>
                <h3>
                  <Emblem slug={r.s.slug} size={28} /> {r.s.name}
                </h3>
                <button className="ghost small" onClick={() => onOpen(r.s.slug)}>
                  Open →
                </button>
              </header>
              <div className="prog-line">
                <span>Units done</span>
                <b>
                  {r.done.length}/{r.s.units.length}
                </b>
              </div>
              <Bar value={pct(r.done.length, r.s.units.length)} label={`${r.done.length} of ${r.s.units.length} units completed`} />
              <div className="prog-line">
                <span>MCQs tried</span>
                <b>
                  {r.seen}/{r.s.mcqs.length}
                </b>
              </div>
              <Bar value={pct(r.seen, r.s.mcqs.length)} label={`${r.seen} of ${r.s.mcqs.length} MCQs attempted`} />
              <div className="prog-line">
                <span>Flashcards known</span>
                <b>
                  {r.known}/{r.cards}
                </b>
              </div>
              <Bar value={pct(r.known, r.cards)} label={`${r.known} of ${r.cards} flashcards known`} />
              {r.due > 0 && <p className="due-note">{r.due} flashcard{r.due === 1 ? '' : 's'} due for review today</p>}
              <ul className="unit-acc">
                {r.units.map((x) => (
                  <li key={x.u.no}>
                    <span>
                      {r.done.includes(x.u.no) ? '✓ ' : ''}Unit {roman(x.u.no)}
                    </span>
                    <Bar value={x.acc} label={x.tried ? `Unit ${roman(x.u.no)} accuracy ${x.acc}% over ${x.tried} answers` : `Unit ${roman(x.u.no)}: no MCQs answered yet`} />
                    <b>{x.tried ? `${x.acc}%` : '–'}</b>
                  </li>
                ))}
              </ul>
              {r.missed.length > 0 && (
                <details className="missed">
                  <summary>Most missed questions</summary>
                  <ol>
                    {r.missed.map((m) => (
                      <li key={m.id}>{m.question}</li>
                    ))}
                  </ol>
                </details>
              )}
            </section>
          ))}
        </div>

        {recent.length > 0 && (
          <>
            <h2 className="sec">Recent quizzes</h2>
            <ol className="recent">
              {[...recent].reverse().map((a) => {
                const sub = subjects.find((x) => x.slug === a.slug)
                const p = pct(a.score, a.total)
                return (
                  <li key={a.t}>
                    <span>
                      {sub && <Emblem slug={sub.slug} size={20} />} {sub?.name} · {a.unit ? `Unit ${roman(a.unit)}` : 'Mixed'}
                      <small>{new Date(a.t).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}</small>
                    </span>
                    <Bar value={p} label={`${a.score} of ${a.total}`} />
                    <b>
                      {a.score}/{a.total}
                    </b>
                  </li>
                )
              })}
            </ol>
          </>
        )}
      </div>
    </main>
  )
}
