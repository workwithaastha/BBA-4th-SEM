const subjects = [
  { code: 'BBA N 401', name: 'Consumer Behaviour', emoji: '🛍️', ready: false },
  { code: 'BBA N 402', name: 'Financial Management', emoji: '💰', ready: false },
  { code: 'BBA N 403', name: 'Production Management', emoji: '🏭', ready: true },
  { code: 'BBA N 404', name: 'Sales Management', emoji: '🤝', ready: false },
]

export default function Subjects({ onBack, greeting }: { onBack: () => void; greeting: { text: string; emoji: string } }) {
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
          {subjects.map((s) => (
            <article key={s.code} className="card">
              <span className="emoji">{s.emoji}</span>
              <small>{s.code}</small>
              <h3>{s.name}</h3>
              <span className={s.ready ? 'badge ok' : 'badge'}>{s.ready ? 'Notes ready' : 'Coming soon'}</span>
            </article>
          ))}
        </div>
      </div>
    </main>
  )
}
