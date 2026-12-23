import { useState } from 'react'
import Markdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { getSubject } from './content'
import Quiz from './Quiz'

type Tab = 'notes' | 'quiz' | 'qa'

const idOf = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

function Doc({ text }: { text: string }) {
  const heads = text
    .split('\n')
    .filter((l) => l.startsWith('## '))
    .map((l) => l.slice(3).trim())
  return (
    <>
      <div className="chips jump">
        {heads.map((h) => (
          <a key={h} className="chip" href={`#${idOf(h)}`} onClick={(e) => {
            e.preventDefault()
            document.getElementById(idOf(h))?.scrollIntoView({ behavior: 'smooth', block: 'start' })
          }}>
            {h.replace(/^UNIT\s+/i, 'Unit ').replace(/:.*/, '')}
          </a>
        ))}
      </div>
      <article className="md">
        <Markdown remarkPlugins={[remarkGfm]} components={{ h2: ({ children }) => <h2 id={idOf(String(children))}>{children}</h2> }}>
          {text}
        </Markdown>
      </article>
    </>
  )
}

export default function SubjectPage({ slug, onBack }: { slug: string; onBack: () => void }) {
  const s = getSubject(slug)
  const tabs: { id: Tab; label: string }[] = []
  if (s?.notes) tabs.push({ id: 'notes', label: '📖 Notes' })
  if (s?.mcqs) tabs.push({ id: 'quiz', label: '✅ MCQ Quiz' })
  if (s?.qa) tabs.push({ id: 'qa', label: '✍️ Q&A' })
  const [tab, setTab] = useState<Tab>(tabs[0]?.id ?? 'notes')
  if (!s) return null
  return (
    <main className="subjects-page subject-page">
      <div className="blob b1" />
      <div className="blob b2" />
      <div className="wrap col">
        <button className="back" onClick={onBack}>
          ← All subjects
        </button>
        <h1>
          {s.emoji} {s.name}
        </h1>
        <p className="lead">{s.code} · Semester 4 · BBA · CSJMU</p>
        <div className="tabs" role="tablist">
          {tabs.map((t) => (
            <button key={t.id} role="tab" aria-selected={tab === t.id} className={tab === t.id ? 'tab on' : 'tab'} onClick={() => setTab(t.id)}>
              {t.label}
            </button>
          ))}
        </div>
        <section className="panel">
          {tab === 'notes' && s.notes && <Doc text={s.notes} />}
          {tab === 'quiz' && s.mcqs && <Quiz mcqs={s.mcqs} />}
          {tab === 'qa' && s.qa && <Doc text={s.qa} />}
        </section>
      </div>
    </main>
  )
}
