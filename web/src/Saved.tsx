import { useState } from 'react'
import Markdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import Icon from './Icon'
import { noteSections, parseQa, roman } from './content'
import type { SubjectInfo } from './content'
import { getNb, toggleNb } from './store'

type Props = { s: SubjectInfo; onChange: () => void }

/** Pulls the saved keys ("n:<unit>:<id>" or "q:<unit>:<id>") for one kind. */
const keysOf = (slug: string, kind: 'n' | 'q') => getNb(slug).filter((k) => k.startsWith(kind + ':'))

export const countSaved = (slug: string) => getNb(slug).length

export function SavedNotes({ s, onChange }: Props) {
  const [keys, setKeys] = useState(() => keysOf(s.slug, 'n'))
  const items = keys.flatMap((k) => {
    const [, u, id] = k.split(':')
    const unit = s.units.find((x) => x.no === Number(u))
    const sec = unit?.notes ? noteSections(unit.notes).find((x) => x.id === id) : undefined
    return unit && sec ? [{ k, unit: unit.no, sec }] : []
  })
  if (!items.length) return <p className="empty-note">Tap the ☆ star next to any heading in the notes to save it here for quick revision.</p>
  return (
    <div className="saved-list">
      {items.map(({ k, unit, sec }) => (
        <article key={k} className="saved-card md">
          <div className="saved-head">
            <small>Unit {roman(unit)}</small>
            <button
              className="star on"
              aria-label="Remove from saved"
              onClick={() => {
                toggleNb(s.slug, k)
                setKeys(keysOf(s.slug, 'n'))
                onChange()
              }}
            >
              <Icon name="star" size={18} />
            </button>
          </div>
          <h3>{sec.title}</h3>
          <Markdown remarkPlugins={[remarkGfm]}>{sec.body.replace(/^::anim .*$/gm, '')}</Markdown>
        </article>
      ))}
    </div>
  )
}

export function SavedQa({ s, onChange }: Props) {
  const [keys, setKeys] = useState(() => keysOf(s.slug, 'q'))
  const items = keys.flatMap((k) => {
    const [, u, id] = k.split(':')
    const unit = s.units.find((x) => x.no === Number(u))
    const it = unit?.qa ? parseQa(unit.qa).flatMap((g) => g.items).find((x) => x.id === id) : undefined
    return unit && it ? [{ k, unit: unit.no, it }] : []
  })
  if (!items.length) return <p className="empty-note">Tap the ☆ star on any Q&amp;A answer to save it here.</p>
  return (
    <div className="saved-list">
      {items.map(({ k, unit, it }) => (
        <details key={k} className="qa-item">
          <summary>
            <span className="qid">{it.id}</span>
            <span className="qtext">{it.q.replace(/\s*\(\d+\s*marks?\)/i, '')}</span>
            <span className="marks">Unit {roman(unit)}</span>
            <button
              type="button"
              className="star on"
              aria-label="Remove from saved"
              onClick={(e) => {
                e.preventDefault()
                e.stopPropagation()
                toggleNb(s.slug, k)
                setKeys(keysOf(s.slug, 'q'))
                onChange()
              }}
            >
              <Icon name="star" size={18} />
            </button>
          </summary>
          <div className="md qa-ans">
            <Markdown remarkPlugins={[remarkGfm]}>{it.a.join('\n').trim()}</Markdown>
          </div>
        </details>
      ))}
    </div>
  )
}
