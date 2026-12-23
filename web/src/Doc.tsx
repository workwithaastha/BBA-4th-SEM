import Markdown from 'react-markdown'
import remarkGfm from 'remark-gfm'

export const idOf = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

/** Markdown article. With toc, a row of jump buttons is built from its "### " sub-headings. */
export default function Doc({ text, toc = false }: { text: string; toc?: boolean }) {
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
            h3: ({ children }) => <h3 id={idOf(String(children))}>{children}</h3>,
          }}
        >
          {text}
        </Markdown>
      </article>
    </>
  )
}
