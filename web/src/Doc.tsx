import Markdown from 'react-markdown'
import { Children, isValidElement, useState } from 'react'
import type { ReactNode } from 'react'
import remarkGfm from 'remark-gfm'
import { getNb, toggleNb } from './store'
import Icon from './Icon'

/** Text of the first bold word of a block quote ("> **Example:** ..."), which decides its colour. */
function firstStrong(node: ReactNode): string {
  for (const c of Children.toArray(node)) {
    if (!isValidElement(c)) continue
    const props = c.props as { children?: ReactNode }
    if (c.type === 'strong') return Children.toArray(props.children).join('')
    const inner = firstStrong(props.children)
    if (inner) return inner
    return ''
  }
  return ''
}
const kindOf = (label: string) => {
  const l = label.toLowerCase()
  if (/example|case|real life|live/.test(l)) return 'ex'
  if (/fact|did you know|data/.test(l)) return 'fact'
  if (/remember|trick|pattern|memory|mnemonic/.test(l)) return 'mem'
  if (/exam|answer|write/.test(l)) return 'exam'
  if (/mistake|careful|trap|avoid/.test(l)) return 'warn'
  if (/why|logic|reason/.test(l)) return 'why'
  return 'note'
}

export const idOf = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

/** Markdown article. With toc, a row of jump buttons is built from its "### " sub-headings. */
export default function Doc({ text, toc = false, save }: { text: string; toc?: boolean; save?: { slug: string; unit: number; onChange?: () => void } }) {
  const [nb, setNb] = useState<string[]>(() => (save ? getNb(save.slug) : []))
  const heads = toc
    ? text
        .split('\n')
        .filter((l) => l.startsWith('### '))
        .map((l) => l.slice(4).trim())
    : []
  return (
    <>
      {heads.length > 1 && (
        <nav className="chips jump" aria-label="Jump to section">
          {heads.map((h) => (
            <button
              key={h}
              className="chip"
              onClick={() => document.getElementById(idOf(h))?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
            >
              {h.replace(/\s*\(.*\)$/, '')}
            </button>
          ))}
        </nav>
      )}
      <article className="md">
        <Markdown
          remarkPlugins={[remarkGfm]}
          components={{
            blockquote: ({ children }) => <aside className={`callout ${kindOf(firstStrong(children))}`}>{children}</aside>,
            h3: ({ children }) => {
              const id = idOf(String(children))
              const key = save ? `n:${save.unit}:${id}` : ''
              return (
                <h3 id={id}>
                  {children}
                  {save && (
                    <button
                      type="button"
                      className={nb.includes(key) ? 'star on' : 'star'}
                      aria-label="Save this section"
                      title="Save this section"
                      onClick={() => {
                        setNb(toggleNb(save.slug, key))
                        save.onChange?.()
                      }}
                    >
                      <Icon name="star" size={18} />
                    </button>
                  )}
                </h3>
              )
            },
          }}
        >
          {text}
        </Markdown>
      </article>
    </>
  )
}
