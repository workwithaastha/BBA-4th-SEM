import { useMemo, useRef, useState } from 'react'
import Markdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { parseQa } from './content'
import { getNb, toggleNb } from './store'
import Icon from './Icon'

/** Q&A as tap-to-open answers, filterable by Short / Long / Numericals. */
export default function QaList({ body, slug, unit, onSave }: { body: string; slug: string; unit: number; onSave?: () => void }) {
  const groups = useMemo(() => parseQa(body), [body])
  const [nb, setNb] = useState<string[]>(() => getNb(slug))
  const [filter, setFilter] = useState('all')
  const box = useRef<HTMLDivElement>(null)
  const setAll = (open: boolean) => box.current?.querySelectorAll('details').forEach((d) => (d.open = open))
  const shown = filter === 'all' ? groups : groups.filter((g) => g.title === filter)
  const total = groups.reduce((n, g) => n + g.items.length, 0)
  return (
    <div ref={box}>
      <div className="qa-bar">
        <div className="chips">
          <button className={filter === 'all' ? 'chip on' : 'chip'} onClick={() => setFilter('all')}>
            All ({total})
          </button>
          {groups.map((g) => (
            <button key={g.title} className={filter === g.title ? 'chip on' : 'chip'} onClick={() => setFilter(g.title)}>
              {g.title} ({g.items.length})
            </button>
          ))}
        </div>
        <div className="row tight">
          <button className="ghost small" onClick={() => setAll(true)}>
            Open all
          </button>
          <button className="ghost small" onClick={() => setAll(false)}>
            Close all
          </button>
        </div>
      </div>
      {shown.map((g) => (
        <section key={g.title} className="qa-group">
          <h3 aria-level={2}>{g.title}</h3>
          {g.items.map((it) => {
            const marks = it.q.match(/\((\d+)\s*marks?\)/i)?.[1]
            return (
              <div key={it.id} className="qa-row">
              <details id={`qa-${it.id}`} className="qa-item">
                <summary>
                  <span className="qid">{it.id}</span>
                  <span className="qtext">{it.q.replace(/\s*\(\d+\s*marks?\)/i, '')}</span>
                  {marks && <span className="marks">{marks} marks</span>}
                </summary>
                <div className="md qa-ans">
                  <Markdown remarkPlugins={[remarkGfm]}>{it.a.join('\n').trim()}</Markdown>
                </div>
              </details>
                <button
                  type="button"
                  className={nb.includes(`q:${unit}:${it.id}`) ? 'star on' : 'star'}
                  aria-label="Save this answer"
                  title="Save this answer"
                  onClick={(e) => {
                    e.preventDefault()
                    e.stopPropagation()
                    setNb(toggleNb(slug, `q:${unit}:${it.id}`))
                    onSave?.()
                  }}
                >
                  <Icon name="star" size={18} />
                </button>
              </div>
            )
          })}
        </section>
      ))}
    </div>
  )
}
