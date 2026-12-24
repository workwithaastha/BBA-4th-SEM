import { useEffect, useMemo } from 'react'
import { getSubject, noteSections, readyParts, roman, subjects } from './content'
import { dueLabel, dueReminders, getLast, unsureItems } from './store'
import { toast } from './toast'
import type { Last } from './store'
import Icon, { Emblem } from './Icon'

const TAB = { notes: 'Notes', quiz: 'MCQs', qa: 'Q&A' } as const

export default function Subjects({ onBack, onOpen, onProgress, onSearch, greeting }: { onBack: () => void; onProgress: () => void; onSearch: () => void; onOpen: (slug: string, resume?: Last) => void; greeting: { text: string } }) {
  const last = getLast()
  const lastSub = last && getSubject(last.slug)
  const lastUnit = lastSub?.units.find((u) => u.no === last?.no)
  // Revision reminders she set, and parts she was not sure about.
  const due = useMemo(
    () =>
      dueReminders().flatMap((d) => {
        const sub = getSubject(d.slug)
        const [no, id] = d.key.split(':')
        const unit = sub?.units.find((u) => u.no === Number(no))
        if (!sub || !unit) return []
        const sec = id === '*' ? null : noteSections(unit.notes ?? '').find((x) => x.id === id)
        if (id !== '*' && !sec) return []
        return [{ ...d, sub, unit, title: sec ? sec.title.replace(/\s*\(.*\)$/, '') : 'Whole unit', anchor: sec?.id }]
      }),
    [],
  )
  const unsure = useMemo(() => unsureItems().length, [])
  useEffect(() => {
    if (due.length && !sessionStorage.getItem('rem-toast')) {
      sessionStorage.setItem('rem-toast', '1')
      toast(`${due.length} revision reminder${due.length > 1 ? 's' : ''} due today. See Revision due at the top.`)
    }
  }, [due.length])
  return (
    <main className="subjects-page">
      <div className="blob b1" />
      <div className="blob b2" />
      <div className="wrap col">
        <button className="back" onClick={onBack}>
          ← Back to desk
        </button>
        <h1>
          {greeting.text}, Astha
        </h1>
        <p className="lead">Let&apos;s study! Pick a subject for Semester 4 · BBA · CSJMU</p>
        {last && lastSub && lastUnit && (
          <button className="resume" onClick={() => onOpen(last.slug, last)}>
            <span className="resume-ic">▶</span>
            <span>
              <small>Continue where you left off</small>
              <b>
                <Emblem slug={lastSub.slug} size={22} /> {lastSub.name} · Unit {roman(lastUnit.no)} · {TAB[last.tab]}
              </b>
            </span>
            <span className="resume-go">Resume →</span>
          </button>
        )}
        {(due.length > 0 || unsure > 0) && (
          <section className="rev-due" aria-label="Revision due">
            <h2>
              <Icon name="clock" size={20} /> {due.length > 0 ? `Revision due (${due.length})` : 'Parts to revise'}
            </h2>
            {due.length === 0 && <p className="muted">You marked {unsure} part{unsure > 1 ? 's' : ''} as not sure yet. Open the notes and look for the amber boxes.</p>}
            <ul>
              {due.slice(0, 6).map((d) => (
                <li key={d.slug + d.key}>
                  <button onClick={() => onOpen(d.slug, { slug: d.slug, no: d.unit.no, tab: 'notes', anchor: d.anchor })}>
                    <Emblem slug={d.slug} size={20} />
                    <span>
                      <b>{d.title}</b>
                      <small>
                        {d.sub.name} · Unit {roman(d.unit.no)} · {dueLabel(d.due)}
                      </small>
                    </span>
                    <span className="resume-go">Revise →</span>
                  </button>
                </li>
              ))}
            </ul>
            {due.length > 6 && <p className="muted">and {due.length - 6} more in your subjects.</p>}
          </section>
        )}
        <button className="resume prog-link" onClick={onSearch}>
          <span className="resume-ic"><Icon name="search" size={22} /></span>
          <span>
            <small>Syllabus topics, notes, Q&A and MCQs</small>
            <b>Search everything</b>
          </span>
          <span className="resume-go">Search →</span>
        </button>
        <button className="resume prog-link" onClick={onProgress}>
          <span className="resume-ic"><Icon name="chart" size={22} /></span>
          <span>
            <small>Streak, quiz scores, weak topics</small>
            <b>My progress</b>
          </span>
          <span className="resume-go">View →</span>
        </button>
        <div className="cards">
          {subjects.map((s) => {
            const parts = readyParts(s)
            const ready = parts.length > 0
            return (
              <button key={s.slug} className="card" disabled={!ready} onClick={() => onOpen(s.slug)}>
                <span className="emoji"><Emblem slug={s.slug} size={64} /></span>
                <small>{s.code}</small>
                <h3 aria-level={2}>{s.name}</h3>
                <span className={ready ? 'badge ok' : 'badge'}>{ready ? parts.join(' · ') : 'Coming soon'}</span>
                {ready && <span className="open">Open →</span>}
              </button>
            )
          })}
        </div>
      </div>
    </main>
  )
}
