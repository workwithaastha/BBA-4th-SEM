import { useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import Markdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { getSubject, roman } from './content'
import type { Mcq, Unit } from './content'
import Doc from './Doc'
import Icon, { Emblem } from './Icon'
import type { IconName } from './Icon'
import QaList from './QaList'
import Quiz from './Quiz'
import { isMuted, setMuted } from './audio'
import { praise } from './toast'
import Flashcards from './Flashcards'
import { SavedNotes, SavedQa } from './Saved'
import Pomodoro from './Pomodoro'
import { addFocusMins, getBest, getBm, getDone, getFc, getLast, getNb, saveBest, saveLast, toggleDone, touchDay } from './store'
import { cardsFor } from './content'
import type { Last } from './store'

type Tab = 'notes' | 'quiz' | 'qa'
type View = { k: 'home' } | { k: 'unit'; no: number; tab: Tab } | { k: 'extra'; id: string } | { k: 'mock' } | { k: 'bm' } | { k: 'flash' }

/** Icon followed by a label. */
const I = ({ n, s = 17, children }: { n: IconName; s?: number; children: ReactNode }) => (
  <span className="i-row">
    <Icon name={n} size={s} />
    {children}
  </span>
)

const short = (t: string) => t.replace(/\s*\(.*\)$/, '')

export default function SubjectPage({ slug, onBack, resume }: { slug: string; onBack: () => void; resume?: Last }) {
  const s = getSubject(slug)
  const [view, setView] = useState<View>(() => {
    const u = resume && resume.slug === slug ? s?.units.find((x) => x.no === resume.no) : undefined
    return u ? { k: 'unit', no: u.no, tab: resume!.tab } : { k: 'home' }
  })
  const [, bump] = useState(0)
  const [bmSnap, setBmSnap] = useState<Mcq[]>([])
  const [bmTab, setBmTab] = useState<'mcq' | 'notes' | 'qa'>('mcq')
  const [focus, setFocus] = useState(false)
  const [secs, setSecs] = useState(0)
  const wasMuted = useRef(false)

  // Focus mode: hide distractions, pause the music, count study time, cheer her on.
  useEffect(() => {
    if (!focus) return
    wasMuted.current = isMuted()
    setMuted(true)
    document.body.classList.add('focus-mode')
    setSecs(0)
    praise.focusOn()
    let t = 0
    const id = setInterval(() => {
      t += 1
      setSecs(t)
      if (t % 600 === 0) praise.focus(t / 60)
    }, 1000)
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setFocus(false)
    window.addEventListener('keydown', esc)
    return () => {
      clearInterval(id)
      window.removeEventListener('keydown', esc)
      document.body.classList.remove('focus-mode')
      if (!wasMuted.current) setMuted(false)
      addFocusMins(Math.floor(t / 60))
      praise.focusDone(Math.floor(t / 60))
    }
  }, [focus])
  useEffect(() => () => document.body.classList.remove('focus-mode'), [])
  useEffect(() => {
    window.scrollTo({ top: 0 })
    if (view.k === 'unit') {
      saveLast({ slug, no: view.no, tab: view.tab })
      touchDay()
    }
  }, [view, slug])
  // Jump to a section or answer picked from search.
  useEffect(() => {
    const a = resume?.anchor
    if (!a || view.k !== 'unit') return
    const id = setTimeout(() => {
      const el = document.getElementById(a)
      if (!el) return
      if (el instanceof HTMLDetailsElement) el.open = true
      el.scrollIntoView({ behavior: 'smooth', block: 'center' })
      el.classList.add('flash-hit')
      setTimeout(() => el.classList.remove('flash-hit'), 2600)
    }, 350)
    return () => clearTimeout(id)
  }, [resume, view.k]) // eslint-disable-line react-hooks/exhaustive-deps
  if (!s) return null

  const done = getDone(slug)
  const pct = s.units.length ? Math.round((done.length / s.units.length) * 100) : 0
  const unit = view.k === 'unit' ? s.units.find((u) => u.no === view.no) : undefined
  const idx = unit ? s.units.indexOf(unit) : -1
  const last = getLast()
  const lastUnit = last ? s.units.find((u) => u.no === last.no) : undefined

  const bmCount = s.mcqs.filter((m) => getBm(slug).includes(m.id)).length
  const nbAll = getNb(slug)
  const nbNotes = nbAll.filter((k) => k.startsWith('n:')).length
  const nbQa = nbAll.filter((k) => k.startsWith('q:')).length
  const savedTotal = bmCount + nbNotes + nbQa
  const cards = cardsFor(s)
  const fcKnown = cards.filter((c) => getFc(slug)[c.id] === 1).length
  const openBm = () => {
    const ids = getBm(slug)
    setBmSnap(s.mcqs.filter((m) => ids.includes(m.id)))
    setView({ k: 'bm' })
  }
  const open = (no: number, tab: Tab = 'notes') => setView({ k: 'unit', no, tab })
  const navClass = (on: boolean) => (on ? 'side-item on' : 'side-item')

  const tabsFor = (u: Unit) => {
    const t: { id: Tab; label: ReactNode }[] = []
    if (u.notes) t.push({ id: 'notes', label: <I n="book">Notes</I> })
    if (u.mcqs.length) t.push({ id: 'quiz', label: <I n="check">MCQs ({u.mcqs.length})</I> })
    if (u.qa) t.push({ id: 'qa', label: <I n="pen">Q&A</I> })
    return t
  }

  return (
    <main className="subjects-page subject-page">
      <div className="blob b1" />
      <div className="blob b2" />
      <div className="wrap col">
        <div className="crumbs">
          <button className="back" onClick={onBack}>
            ← All subjects
          </button>
          <span className="crumb">
            <Emblem slug={s.slug} size={24} /> {s.name}
            {unit && <> › Unit {roman(unit.no)}</>}
          </span>
          <button className={focus ? 'focus-btn on' : 'focus-btn'} onClick={() => setFocus((f) => !f)} title="Hide distractions and pause the music (Esc to exit)">
            <I n="focus">{focus ? `Focusing ${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')} · Exit` : 'Focus mode'}</I>
          </button>
        </div>

        <div className="sp-layout">
          <aside className="sp-side" aria-label="Units">
            <button className={navClass(view.k === 'home')} onClick={() => setView({ k: 'home' })}>
              <b><I n="home">Overview</I></b>
            </button>
            {s.units.map((u) => (
              <button key={u.no} className={navClass(view.k === 'unit' && view.no === u.no)} onClick={() => open(u.no)}>
                <b>Unit {roman(u.no)}</b>
                <small className="lbl">{short(u.title)}</small>
                {done.includes(u.no) && <i className="tick">✓</i>}
              </button>
            ))}
            {s.extras.map((x) => (
              <button key={x.id} className={navClass(view.k === 'extra' && view.id === x.id)} onClick={() => setView({ k: 'extra', id: x.id })}>
                <b>
                  <Icon name={x.icon} size={18} /> {x.title}
                </b>
              </button>
            ))}
            {s.mcqs.length > 0 && (
              <button className={navClass(view.k === 'mock')} onClick={() => setView({ k: 'mock' })}>
                <b><I n="bolt">Mock test</I></b>
              </button>
            )}
            {cards.length > 0 && (
              <button className={navClass(view.k === 'flash')} onClick={() => setView({ k: 'flash' })}>
                <b><I n="cards">Flashcards</I></b>
              </button>
            )}
            <button className={navClass(view.k === 'bm')} onClick={openBm}>
              <b><I n="bookmark">Saved{savedTotal > 0 && ` (${savedTotal})`}</I></b>
            </button>
          </aside>

          <section className={view.k === 'unit' || view.k === 'bm' ? 'sp-main has-tabs' : 'sp-main'}>
            {view.k === 'home' && (
              <>
                <div className="hero-card">
                  <span className="big-emoji"><Emblem slug={s.slug} size={84} /></span>
                  <div>
                    <h1>{s.name}</h1>
                    <p className="lead">{s.code} · Semester 4 · BBA · CSJMU</p>
                    <div className="progress" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} aria-label="Units completed">
                      <span style={{ width: `${pct}%` }} />
                    </div>
                    <p className="muted">
                      {done.length} of {s.units.length} units completed · {s.mcqs.length} MCQs · {s.units.filter((u) => u.qa).length} units with Q&A
                    </p>
                  </div>
                </div>
                {last && last.slug === slug && lastUnit && (
                  <button className="resume" onClick={() => open(lastUnit.no, last.tab)}>
                    <span className="resume-ic">▶</span>
                    <span>
                      <small>Continue where you left off</small>
                      <b>
                        Unit {roman(lastUnit.no)} · {short(lastUnit.title)} · {{ notes: 'Notes', quiz: 'MCQs', qa: 'Q&A' }[last.tab]}
                      </b>
                    </span>
                    <span className="resume-go">Resume →</span>
                  </button>
                )}
                {s.intro && (
                  <details className="about">
                    <summary>About these notes</summary>
                    <div className="md">
                      <Markdown remarkPlugins={[remarkGfm]}>{s.intro}</Markdown>
                    </div>
                  </details>
                )}
                <h2 className="sec">Units</h2>
                <div className="unit-grid">
                  {s.units.map((u) => {
                    const best = getBest(slug, u.no)
                    return (
                      <button key={u.no} className="unit-card" onClick={() => open(u.no)}>
                        <span className="unit-no">{roman(u.no)}</span>
                        <h3>{short(u.title)}</h3>
                        <div className="tags">
                          {u.notes && <span><I n="book" s={14}>Notes</I></span>}
                          {u.mcqs.length > 0 && <span><I n="check" s={14}>{u.mcqs.length} MCQs</I></span>}
                          {u.qa && <span><I n="pen" s={14}>Q&A</I></span>}
                        </div>
                        <div className="unit-foot">
                          {done.includes(u.no) ? <b className="okc">✓ Completed</b> : <span>Start →</span>}
                          {best && (
                            <span>
                              Best {best.score}/{best.total}
                            </span>
                          )}
                        </div>
                      </button>
                    )
                  })}
                </div>
                <h2 className="sec">Revision tools</h2>
                <div className="unit-grid">
                  {s.extras.map((x) => (
                    <button key={x.id} className="unit-card tool" onClick={() => setView({ k: 'extra', id: x.id })}>
                      <span className="unit-no"><Icon name={x.icon} size={26} /></span>
                      <h3>{x.title}</h3>
                    </button>
                  ))}
                  {s.mcqs.length > 0 && (
                    <button className="unit-card tool" onClick={() => setView({ k: 'mock' })}>
                      <span className="unit-no"><Icon name="bolt" size={26} /></span>
                      <h3>Mock test</h3>
                      <div className="tags">
                        <span>{s.mcqs.length} questions, all units</span>
                      </div>
                      {getBest(slug, 0) && (
                        <div className="unit-foot">
                          <span>
                            Best {getBest(slug, 0)!.score}/{getBest(slug, 0)!.total}
                          </span>
                        </div>
                      )}
                    </button>
                  )}
                  {cards.length > 0 && (
                    <button className="unit-card tool" onClick={() => setView({ k: 'flash' })}>
                      <span className="unit-no"><Icon name="cards" size={26} /></span>
                      <h3>Flashcards</h3>
                      <div className="tags">
                        <span>{cards.length} cards</span>
                      </div>
                      <div className="unit-foot">
                        <span>{fcKnown} known</span>
                      </div>
                    </button>
                  )}
                  <button className="unit-card tool" onClick={openBm}>
                    <span className="unit-no"><Icon name="bookmark" size={26} /></span>
                    <h3>Saved for revision</h3>
                    <div className="tags">
                      <span>{bmCount} MCQs</span>
                      <span>{nbNotes} notes</span>
                      <span>{nbQa} Q&A</span>
                    </div>
                  </button>
                </div>
              </>
            )}

            {view.k === 'unit' && unit && (
              <>
                <div className="unit-head">
                  <small>
                    UNIT {roman(unit.no)} OF {roman(s.units.length)}
                  </small>
                  <h1>{unit.title}</h1>
                </div>
                <div className="tabs sticky-tabs" role="tablist">
                  {tabsFor(unit).map((t) => (
                    <button key={t.id} role="tab" aria-selected={view.tab === t.id} className={view.tab === t.id ? 'tab on' : 'tab'} onClick={() => setView({ ...view, tab: t.id })}>
                      {t.label}
                    </button>
                  ))}
                </div>
                <div className="panel">
                  {view.tab === 'notes' && unit.notes && <Doc text={unit.notes} toc save={{ slug, unit: unit.no, onChange: () => bump((n) => n + 1) }} />}
                  {view.tab === 'quiz' && (
                    <Quiz
                      key={unit.no}
                      slug={slug}
                      onBookmark={() => bump((n) => n + 1)}
                      mcqs={unit.mcqs}
                      locked
                      onDone={(u, score, total) => {
                        saveBest(slug, u, score, total)
                        bump((n) => n + 1)
                        praise.quiz((score / total) * 100)
                      }}
                    />
                  )}
                  {view.tab === 'qa' && unit.qa && <QaList body={unit.qa} slug={slug} unit={unit.no} onSave={() => bump((n) => n + 1)} />}
                </div>
                <div className="unit-nav">
                  <button className="ghost" disabled={idx <= 0} onClick={() => open(s.units[idx - 1].no)}>
                    ← {idx > 0 ? `Unit ${roman(s.units[idx - 1].no)}` : 'Previous'}
                  </button>
                  <button
                    className={done.includes(unit.no) ? 'primary done' : 'primary'}
                    onClick={() => {
                      const was = done.includes(unit.no)
                      toggleDone(slug, unit.no)
                      touchDay()
                      bump((n) => n + 1)
                      if (!was) (done.length + 1 >= s.units.length ? praise.subject : praise.unit)()
                    }}
                  >
                    {done.includes(unit.no) ? '✓ Completed (tap to undo)' : 'Mark unit as completed'}
                  </button>
                  <button className="ghost" disabled={idx >= s.units.length - 1} onClick={() => open(s.units[idx + 1].no)}>
                    {idx < s.units.length - 1 ? `Unit ${roman(s.units[idx + 1].no)}` : 'Next'} →
                  </button>
                </div>
              </>
            )}

            {view.k === 'extra' && (
              <div className="panel">
                <Doc text={`## ${s.extras.find((x) => x.id === view.id)?.title}\n\n${s.extras.find((x) => x.id === view.id)?.body ?? ''}`} />
              </div>
            )}

            {view.k === 'mock' && (
              <>
                <div className="unit-head">
                  <small>ALL UNITS</small>
                  <h1>Mock test</h1>
                </div>
                <div className="panel">
                  <Quiz
                    slug={slug}
                    mock
                    onBookmark={() => bump((n) => n + 1)}
                    mcqs={s.mcqs}
                    onDone={(u, score, total) => {
                      saveBest(slug, u === 0 ? 0 : u, score, total)
                      bump((n) => n + 1)
                      praise.quiz((score / total) * 100)
                    }}
                  />
                </div>
              </>
            )}
            {view.k === 'flash' && (
              <>
                <div className="unit-head">
                  <small>FLIP AND REVISE</small>
                  <h1>Flashcards</h1>
                </div>
                <div className="panel">
                  <Flashcards s={s} onChange={() => bump((n) => n + 1)} />
                </div>
              </>
            )}
            {view.k === 'bm' && (
              <>
                <div className="unit-head">
                  <small>YOUR SAVED ITEMS</small>
                  <h1>Saved for revision</h1>
                </div>
                <div className="tabs sticky-tabs" role="tablist">
                  {(
                    [
                      ['mcq', <I n="check">MCQs ({bmCount})</I>],
                      ['notes', <I n="book">Notes ({nbNotes})</I>],
                      ['qa', <I n="pen">Q&A ({nbQa})</I>],
                    ] as const
                  ).map(([id, label]) => (
                    <button key={id} role="tab" aria-selected={bmTab === id} className={bmTab === id ? 'tab on' : 'tab'} onClick={() => setBmTab(id)}>
                      {label}
                    </button>
                  ))}
                </div>
                <div className="panel">
                  {bmTab === 'mcq' && <Quiz slug={slug} mcqs={bmSnap} empty="Tap the ☆ star on any MCQ to save it here for quick revision." onBookmark={() => bump((n) => n + 1)} />}
                  {bmTab === 'notes' && <SavedNotes s={s} onChange={() => bump((n) => n + 1)} />}
                  {bmTab === 'qa' && <SavedQa s={s} onChange={() => bump((n) => n + 1)} />}
                </div>
              </>
            )}
          </section>
        </div>
      </div>
      {focus && <Pomodoro />}
    </main>
  )
}
