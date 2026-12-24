import Markdown from 'react-markdown'
import { Children, isValidElement, useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import remarkGfm from 'remark-gfm'
import { getNb, getRead, getRem, getUnd, setRead, setRem, setUnd, toggleNb } from './store'
import { SectionCheck, UnitCheck } from './Revise'
import Icon from './Icon'
import Explainer from './Explainer'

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
const THEMES = [['dark', 'Dark'], ['sepia', 'Sepia'], ['paper', 'Paper']] as const
const pref = (k: string, ok: string[], d: string) => {
  try {
    const v = localStorage.getItem(k)
    return v && ok.includes(v) ? v : d
  } catch {
    return d
  }
}
const savePref = (k: string, v: string) => {
  try {
    localStorage.setItem(k, v)
  } catch {
    /* ignore */
  }
}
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

/** A note section's text. A line "::anim some-id::" is swapped for the animated explainer with that id. */
function Body({ text }: { text: string }) {
  const parts = text.split(/^::anim ([a-z0-9-]+)::\s*$/m)
  return (
    <>
      {parts.map((p, i) =>
        i % 2 ? (
          <Explainer key={i} id={p} />
        ) : p.trim() ? (
          <Markdown key={i} remarkPlugins={[remarkGfm]} components={{ blockquote: Quote }}>
            {p}
          </Markdown>
        ) : null,
      )}
    </>
  )
}

/** Markdown article. With toc, a row of jump buttons is built from its "### " sub-headings. With save (the unit notes), the
 *  article is shown as numbered section cards she can tick off as read, with a reading bar, a text size control and a
 *  chip row that follows where she is. */
export default function Doc({ text, toc = false, save }: { text: string; toc?: boolean; save?: { slug: string; unit: number; onChange?: () => void } }) {
  const [nb, setNb] = useState<string[]>(() => (save ? getNb(save.slug) : []))
  const [size, setSize] = useState(getSize)
  const [theme, setTheme] = useState(() => pref('rtheme', THEMES.map((t) => t[0]), 'dark'))
  const [serif, setSerif] = useState(() => pref('rfont', ['sans', 'serif'], 'sans') === 'serif')
  const [one, setOne] = useState(false)
  const [cur, setCur] = useState(0)
  const [read, setReadState] = useState<string[]>(() => (save ? getRead(save.slug) : []))
  const [und, setUndState] = useState(() => (save ? getUnd(save.slug) : {}))
  const [rem, setRemState] = useState(() => (save ? getRem(save.slug) : {}))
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
  const unitKey = `${save?.unit}:*`
  const setU = (key: string, v: 'got' | 'unsure' | null) => {
    if (!save) return
    setUndState(setUnd(save.slug, key, v))
    save.onChange?.()
  }
  const setR = (key: string, days: number | null) => {
    if (save) setRemState(setRem(save.slug, key, days))
  }
  const gotN = save ? parts.secs.filter((x) => und[rk(x.id)] === 'got').length : 0
  const unsureSecs = save ? parts.secs.filter((x) => und[rk(x.id)] === 'unsure') : []
  const mark = (ids: string[], on: boolean) => {
    if (save) setReadState(setRead(save.slug, ids.map(rk), on))
    save?.onChange?.()
  }

  const goto = (i: number) => {
    setCur(Math.max(0, Math.min(parts.secs.length - 1, i)))
    document.querySelector('.reader-bar')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }
  useEffect(() => {
    if (!one) return undefined
    const k = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest('input,textarea,select')) return
      if (e.key === 'ArrowRight') setCur((c) => Math.min(parts.secs.length - 1, c + 1))
      else if (e.key === 'ArrowLeft') setCur((c) => Math.max(0, c - 1))
      else return
      document.querySelector('.reader-bar')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [one, parts.secs.length])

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
              className={(one ? parts.secs[cur]?.id === idOf(h) : active === idOf(h)) ? 'chip on' : read.includes(rk(idOf(h))) && save ? 'chip seen' : 'chip'}
              onClick={() => (one ? goto(parts.secs.findIndex((x) => x.id === idOf(h))) : document.querySelector(`[data-id="${idOf(h)}"]`) ?? document.getElementById(idOf(h)))?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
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
            <button onClick={() => changeSize(-1)} disabled={size === 0} aria-label="A− smaller text">
              A−
            </button>
            <button onClick={() => changeSize(1)} disabled={size === SIZES.length - 1} aria-label="A+ bigger text">
              A+
            </button>
            <button onClick={() => mark(parts.secs.map((x) => x.id), readN < parts.secs.length)}>{readN < parts.secs.length ? 'Mark all read' : 'Clear ticks'}</button>
          </span>
        </div>
      )}
      {save && parts.secs.length > 0 && (
        <details className="rb-set">
          <summary>Reading style</summary>
          <div className="rb-row">
            <span>Page</span>
            {THEMES.map(([k, l]) => (
              <button key={k} className={theme === k ? 'chip on' : 'chip'} onClick={() => { setTheme(k); savePref('rtheme', k) }}>
                {l}
              </button>
            ))}
          </div>
          <div className="rb-row">
            <span>Font</span>
            <button className={!serif ? 'chip on' : 'chip'} onClick={() => { setSerif(false); savePref('rfont', 'sans') }}>
              Clean
            </button>
            <button className={serif ? 'chip on' : 'chip'} onClick={() => { setSerif(true); savePref('rfont', 'serif') }}>
              Book
            </button>
          </div>
          <div className="rb-row">
            <span>View</span>
            <button className={!one ? 'chip on' : 'chip'} onClick={() => setOne(false)}>
              All sections
            </button>
            <button className={one ? 'chip on' : 'chip'} onClick={() => { setOne(true); setCur(Math.max(0, parts.secs.findIndex((x) => x.id === active))) }}>
              One at a time
            </button>
          </div>
        </details>
      )}
      <article className={save ? `md notes ${SIZES[size]} th-${theme}${serif ? ' serif' : ''}` : 'md'}>
        {save ? (
          <>
            {parts.intro.trim() && <Markdown remarkPlugins={[remarkGfm]} components={{ blockquote: Quote }}>{parts.intro}</Markdown>}
            {parts.secs.map((x, n) => (one && n !== cur ? null : { x, n })).filter(Boolean).map((it) => {
              const { x, n } = it as { x: (typeof parts.secs)[number]; n: number }
              const key = `n:${save.unit}:${x.id}`
              const done = read.includes(rk(x.id))
              return (
                <section key={x.id} data-id={x.id} className={done ? 'nsec done' : 'nsec'}>
                  <header className="nsec-h">
                    <span className="nsec-n">{n + 1}</span>
                    <h3 id={x.id} aria-level={2}>{x.title}</h3>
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
                  <Body text={x.body} />
                  <SectionCheck
                    title={x.title}
                    und={und[rk(x.id)]}
                    rem={rem[rk(x.id)]}
                    onUnd={(v) => {
                      setU(rk(x.id), v)
                      if (v === 'got' && !done) mark([x.id], true)
                    }}
                    onRem={(d) => setR(rk(x.id), d)}
                  />
                  {one && n > 0 && (
                    <button type="button" className="nsec-prev" onClick={() => goto(n - 1)}>
                      ← {parts.secs[n - 1].title.replace(/\s*\(.*\)$/, '')}
                    </button>
                  )}
                  {n < parts.secs.length - 1 && (
                    <button
                      type="button"
                      className="nsec-next"
                      onClick={() => {
                        if (!done) mark([x.id], true)
                        if (one) goto(n + 1)
                        else document.querySelector(`[data-id="${parts.secs[n + 1].id}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
                      }}
                    >
                      {done ? 'Next' : 'Got it, next'}: {parts.secs[n + 1].title.replace(/\s*\(.*\)$/, '')} →
                    </button>
                  )}
                </section>
              )
            })}
            {parts.secs.length > 0 && (!one || cur === parts.secs.length - 1) && (
              <UnitCheck
                total={parts.secs.length}
                got={gotN}
                unsure={unsureSecs.length}
                und={und[unitKey]}
                rem={rem[unitKey]}
                onUnd={(v) => setU(unitKey, v)}
                onRem={(d) => setR(unitKey, d)}
                unsureList={unsureSecs.map((x) => ({ id: x.id, title: x.title }))}
                onJump={(id) => {
                  if (one) goto(parts.secs.findIndex((x) => x.id === id))
                  else document.querySelector(`[data-id="${id}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
                }}
              />
            )}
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
