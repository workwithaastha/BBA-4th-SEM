import { readyParts, subjects } from './content'

export default function Subjects({ onBack, onOpen, greeting }: { onBack: () => void; onOpen: (slug: string) => void; greeting: { text: string; emoji: string } }) {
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
