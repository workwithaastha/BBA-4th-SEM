import Markdown from 'react-markdown'
import { Children, isValidElement, useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import remarkGfm from 'remark-gfm'
import { getNb, getRead, setRead, toggleNb } from './store'
import Icon from './Icon'

const Quote = ({ children }: { children?: ReactNode }) => <aside className={`callout ${kindOf(firstStrong(children))}`}>{children}</aside>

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

const SIZES = ['fs0', 'fs1', 'fs2', 'fs3']
const getSize = () => {
  try {
    const n = Number(localStorage.getItem('rsize'))
    return n >= 0 && n < SIZES.length && localStorage.getItem('rsize') !== null ? n : 1
  } catch {
    return 1
  }
}

/** Split the notes into the opening text and one block per "### " section. */
function split(text: string) {
  const lines = text.split('\n')
  const intro: string[] = []
  const secs: { title: string; id: string; body: string[] }[] = []
  for (const l of lines) {
    if (l.startsWith('### ')) {
      const title = l.slice(4).trim()
      secs.push({ title, id: idOf(title), body: [] })
    } else (secs.length ? secs[secs.length - 1].body : intro).push(l)
  }
  return { intro: intro.join('\n'), secs: secs.map((x) => ({ ...x, body: x.body.join('\n') })) }
}

/** Markdown article. With toc, a row of jump buttons is built from its "### " sub-headings. With save (the unit notes), the
 *  article is shown as numbered section cards she can tick off as read, with a reading bar, a text size control and a
 *  chip row that follows where she is. */
export default function Doc({ text, toc = false, save }: { text: string; toc?: boolean; save?: { slug: string; unit: number; onChange?: () => void } }) {
  const [nb, setNb] = useState<string[]>(() => (save ? getNb(save.slug) : []))
  const [size, setSize] = useState(getSize)
  const [read, setReadState] = useState<string[]>(() => (save ? getRead(save.slug) : []))
  const [active, setActive] = useState('')
  const [scroll, setScroll] = useState(0)
  const parts = useMemo(() => split(text), [text])
  const words = useMemo(() => text.split(/\s+/).length, [text])
  const rk = (id: string) => `${save?.unit}:${id}`
  const readN = save ? parts.secs.filter((x) => read.includes(rk(x.id))).length : 0
  const changeSize = (d: number) => {
    const n = Math.max(0, Math.min(SIZES.length - 1, size + d))
    setSize(n)
    try {
      localStorage.setItem('rsize', String(n))
    } catch {
      /* ignore */
    }
  }
  const mark = (ids: string[], on: boolean) => {
    if (save) setReadState(setRead(save.slug, ids.map(rk), on))
    save?.onChange?.()
  }

  // Reading progress bar and the chip that follows the section on screen.
  useEffect(() => {
    if (!save) return undefined
    let raf = 0
    const upd = () => {
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(() => {
        const el = document.querySelector('.md.notes')
        if (!el) return
        const r = el.getBoundingClientRect()
        const total = r.height - window.innerHeight * 0.6
        setScroll(total > 0 ? Math.max(0, Math.min(1, -r.top / total)) : 0)
        let cur = ''
        el.querySelectorAll<HTMLElement>('.nsec').forEach((n) => {
          if (n.getBoundingClientRect().top < window.innerHeight * 0.35) cur = n.dataset.id ?? ''
        })
        setActive(cur)
      })
    }
    upd()
    window.addEventListener('scroll', upd, { passive: true })
    window.addEventListener('resize', upd)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('scroll', upd)
      window.removeEventListener('resize', upd)
    }
  }, [save, text])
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
              className={active === idOf(h) ? 'chip on' : read.includes(rk(idOf(h))) && save ? 'chip seen' : 'chip'}
              onClick={() => (document.querySelector(`[data-id="${idOf(h)}"]`) ?? document.getElementById(idOf(h)))?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
            >
              {h.replace(/\s*\(.*\)$/, '')}
            </button>
          ))}
        </nav>
      )}
      {save && (
        <div className="read-prog" aria-hidden>
          <i style={{ width: `${scroll * 100}%` }} />
        </div>
      )}
      {save && parts.secs.length > 0 && (
        <div className="reader-bar">
          <span className="rb-stat">
            <b>
              {readN} of {parts.secs.length}
            </b>{' '}
            sections read · about {Math.max(1, Math.round(words / 180))} min
          </span>
          <span className="rb-bar" aria-hidden>
            <i style={{ width: `${(readN / parts.secs.length) * 100}%` }} />
          </span>
          <span className="rb-ctl" role="group" aria-label="Text size">
            <button onClick={() => changeSize(-1)} disabled={size === 0} aria-label="Smaller text">
              A−
            </button>
            <button onClick={() => changeSize(1)} disabled={size === SIZES.length - 1} aria-label="Bigger text">
              A+
            </button>
            <button onClick={() => mark(parts.secs.map((x) => x.id), readN < parts.secs.length)}>{readN < parts.secs.length ? 'Mark all read' : 'Clear ticks'}</button>
          </span>
        </div>
      )}
      <article className={save ? `md notes ${SIZES[size]}` : 'md'}>
        {save ? (
          <>
            {parts.intro.trim() && <Markdown remarkPlugins={[remarkGfm]} components={{ blockquote: Quote }}>{parts.intro}</Markdown>}
            {parts.secs.map((x, n) => {
              const key = `n:${save.unit}:${x.id}`
              const done = read.includes(rk(x.id))
              return (
                <section key={x.id} data-id={x.id} className={done ? 'nsec done' : 'nsec'}>
                  <header className="nsec-h">
                    <span className="nsec-n">{n + 1}</span>
                    <h3 id={x.id}>{x.title}</h3>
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
                    <button type="button" className={done ? 'rd-btn on' : 'rd-btn'} aria-pressed={done} onClick={() => mark([x.id], !done)}>
                      <Icon name="check" size={15} /> {done ? 'Read' : 'Mark read'}
                    </button>
                  </header>
                  <Markdown remarkPlugins={[remarkGfm]} components={{ blockquote: Quote }}>
                    {x.body}
                  </Markdown>
                  {n < parts.secs.length - 1 && (
                    <button
                      type="button"
                      className="nsec-next"
                      onClick={() => {
                        if (!done) mark([x.id], true)
                        document.querySelector(`[data-id="${parts.secs[n + 1].id}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
                      }}
                    >
                      {done ? 'Next' : 'Got it, next'}: {parts.secs[n + 1].title.replace(/\s*\(.*\)$/, '')} →
                    </button>
                  )}
                </section>
              )
            })}
          </>
        ) : (
          <Markdown remarkPlugins={[remarkGfm]} components={{ blockquote: Quote }}>
            {text}
          </Markdown>
        )}
      </article>
    </>
  )
}
