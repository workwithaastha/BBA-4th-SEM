import { getSubject, readyParts, roman, subjects } from './content'
import { getLast } from './store'
import type { Last } from './store'

const TAB = { notes: 'Notes', quiz: 'MCQs', qa: 'Q&A' } as const

export default function Subjects({ onBack, onOpen, onProgress, onSearch, greeting }: { onBack: () => void; onProgress: () => void; onSearch: () => void; onOpen: (slug: string, resume?: Last) => void; greeting: { text: string; emoji: string } }) {
  const last = getLast()
  const lastSub = last && getSubject(last.slug)
  const lastUnit = lastSub?.units.find((u) => u.no === last?.no)
  return (
    <main className="subjects-page">
      <div className="blob b1" />
      <div className="blob b2" />
      <div className="wrap col">
        <button className="back" onClick={onBack}>
          ← Back to desk
        </button>
        <h1>
          {greeting.text}, Astha! {greeting.emoji}
        </h1>
        <p className="lead">Let&apos;s study! Pick a subject for Semester 4 · BBA · CSJMU</p>
        {last && lastSub && lastUnit && (
          <button className="resume" onClick={() => onOpen(last.slug, last)}>
            <span className="resume-ic">▶</span>
            <span>
              <small>Continue where you left off</small>
              <b>
                {lastSub.emoji} {lastSub.name} · Unit {roman(lastUnit.no)} · {TAB[last.tab]}
              </b>
            </span>
            <span className="resume-go">Resume →</span>
          </button>
        )}
        <button className="resume prog-link" onClick={onSearch}>
          <span className="resume-ic">🔎</span>
          <span>
            <small>Syllabus topics, notes, Q&A and MCQs</small>
            <b>Search everything</b>
          </span>
          <span className="resume-go">Search →</span>
        </button>
        <button className="resume prog-link" onClick={onProgress}>
          <span className="resume-ic">📊</span>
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
                <span className="emoji">{s.emoji}</span>
                <small>{s.code}</small>
                <h3>{s.name}</h3>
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
