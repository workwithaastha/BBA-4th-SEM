import { useMemo } from 'react'
import { sfx } from './audio'
import type { ReactNode } from 'react'

/** SVG goo (metaball) filters. Render once near the app root. */
export function GooDefs() {
  return (
    <svg className="goo-defs" width="0" height="0" aria-hidden>
      <defs>
        <filter id="goo" x="-20%" y="-60%" width="140%" height="220%">
          <feGaussianBlur in="SourceGraphic" stdDeviation="9" result="blur" />
          <feColorMatrix in="blur" mode="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 22 -9" />
        </filter>
        <filter id="goo-big" x="-10%" y="-10%" width="120%" height="120%">
          <feGaussianBlur in="SourceGraphic" stdDeviation="22" result="blur" />
          <feColorMatrix in="blur" mode="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 24 -11" />
        </filter>
      </defs>
    </svg>
  )
}

/** Gooey pill button: drops stretch out of the pill and merge back. */
export function GooButton({ onClick, disabled, children }: { onClick: () => void; disabled?: boolean; children: ReactNode }) {
  return (
    <button className="goo-btn" onClick={onClick} disabled={disabled} onPointerEnter={sfx.tick}>
      <span className="goo-layer" aria-hidden>
        <span className="pill" />
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <span key={i} className={`drop d${i}`} />
        ))}
      </span>
      <span className="goo-label">{children}</span>
    </button>
  )
}

/** Blackish-gray storm clouds: [light core, dark edge]. */
const WIPE_COLORS: [string, string][] = [
  ['#3a3d45', '#0b0b0e'],
  ['#2b2d33', '#050506'],
  ['#4a4d56', '#101114'],
  ['#23252b', '#030304'],
]

/** Full-screen goo wipe: blobs grow to cover the page ("in"), then shrink away ("out"). */
export function GooWipe({ phase }: { phase: 'in' | 'out' }) {
  const blobs = useMemo(
    () =>
      Array.from({ length: 20 }, (_, i) => {
        const c = i % 5
        const r = Math.floor(i / 5)
        const jitter = (n: number) => (((i * 37 + n * 11) % 100) / 100 - 0.5) * 10
        return {
          x: c * 30 - 10 + jitter(1),
          y: r * 40 - 10 + jitter(2),
          d: (((i * 53) % 100) / 100) * 0.4,
          color: WIPE_COLORS[i % WIPE_COLORS.length],
        }
      }),
    [],
  )
  return (
    <div className={`goo-wipe ${phase}`} aria-hidden>
      <span className="wipe-fill" />
      {blobs.map((b, i) => (
        <span key={i} className="wb" style={{ left: `${b.x}%`, top: `${b.y}%`, animationDelay: `${b.d}s`, background: `radial-gradient(circle at 38% 34%, ${b.color[0]} 0%, ${b.color[1]} 72%)` }} />
      ))}
    </div>
  )
}
