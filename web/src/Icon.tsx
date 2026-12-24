import type { ReactNode } from 'react'

/**
 * Hand-drawn icon set: 24px grid, rounded strokes, a soft filled shape behind the line (duotone).
 * Icons follow the text colour, so they work with every theme and focus state.
 */
const P: Record<string, ReactNode> = {
  book: (
    <>
      <path className="d" d="M4 5.5C6.6 4.6 9.6 4.8 12 6.4V19c-2.4-1.6-5.4-1.8-8-.9z" />
      <path d="M12 6.4c2.4-1.6 5.4-1.8 8-.9V18c-2.6-.9-5.6-.7-8 .9M12 6.4V19M4 5.5v12.6" />
    </>
  ),
  check: (
    <>
      <circle className="d" cx="12" cy="12" r="8.5" />
      <path d="M8 12.4l2.7 2.7L16.2 9.4" />
    </>
  ),
  pen: (
    <>
      <path className="d" d="M15.5 4.5l4 4L9 19l-5 1 1-5z" />
      <path d="M15.5 4.5l4 4L9 19l-5 1 1-5zM13.5 6.5l4 4" />
    </>
  ),
  target: (
    <>
      <circle className="d" cx="12" cy="12" r="8" />
      <circle cx="12" cy="12" r="8" />
      <circle cx="12" cy="12" r="4.2" />
      <path d="M12 12l6.5-6.5M16.6 5.4l1.9.1.1 1.9" />
    </>
  ),
  home: (
    <>
      <path className="d" d="M5 11l7-6 7 6v8H5z" />
      <path d="M4 11.5L12 5l8 6.5M6 10v9h12v-9M10 19v-5h4v5" />
    </>
  ),
  bolt: (
    <>
      <path className="d" d="M13.5 3L5.5 13.5h5.5L10 21l8.5-11h-5.7z" />
      <path d="M13.5 3L5.5 13.5h5.5L10 21l8.5-11h-5.7z" />
    </>
  ),
  cards: (
    <>
      <rect className="d" x="3.5" y="8" width="11" height="12" rx="2" transform="rotate(-8 9 14)" />
      <rect x="9" y="4.5" width="11" height="12" rx="2" transform="rotate(8 14.5 10.5)" />
      <path d="M12.5 9.5l1.2 2.3 2.5.4-1.8 1.7.5 2.5-2.4-1.2" />
    </>
  ),
  bookmark: (
    <>
      <path className="d" d="M7 4h10v16l-5-3.6L7 20z" />
      <path d="M7 4h10v16l-5-3.6L7 20z" />
    </>
  ),
  search: (
    <>
      <circle className="d" cx="10.5" cy="10.5" r="6" />
      <circle cx="10.5" cy="10.5" r="6" />
      <path d="M15 15l5 5M8 9.5a3 3 0 012.4-1.6" />
    </>
  ),
  chart: (
    <>
      <path className="d" d="M5 19V12h3.5v7zM10.3 19V6h3.5v13zM15.6 19v-9H19v9z" />
      <path d="M4 20h16M5 19V12h3.5v7M10.3 19V6h3.5v13M15.6 19v-9H19v9" />
    </>
  ),
  flame: (
    <>
      <path className="d" d="M12 3c.6 3.2 5 5.5 5 10a5 5 0 01-10 0c0-1.7.8-3 1.8-4 .2 1.3.9 2 1.7 2.3C10 8.5 10.6 5.4 12 3z" />
      <path d="M12 3c.6 3.2 5 5.5 5 10a5 5 0 01-10 0c0-1.7.8-3 1.8-4 .2 1.3.9 2 1.7 2.3C10 8.5 10.6 5.4 12 3zM12 18a2 2 0 01-2-2c0-1.2 1-1.8 2-3 1 1.2 2 1.8 2 3a2 2 0 01-2 2z" />
    </>
  ),
  clock: (
    <>
      <circle className="d" cx="12" cy="12" r="8.5" />
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5V12l3 2" />
    </>
  ),
  expand: <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />,
  shrink: <path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5" />,
  volume: (
    <>
      <path className="d" d="M4 9.5h3.5L12 6v12l-4.5-3.5H4z" />
      <path d="M4 9.5h3.5L12 6v12l-4.5-3.5H4zM15.5 9a4 4 0 010 6M18 6.5a7.5 7.5 0 010 11" />
    </>
  ),
  mute: (
    <>
      <path className="d" d="M4 9.5h3.5L12 6v12l-4.5-3.5H4z" />
      <path d="M4 9.5h3.5L12 6v12l-4.5-3.5H4zM16 9.5l4.5 5M20.5 9.5l-4.5 5" />
    </>
  ),
  focus: (
    <>
      <circle className="d" cx="12" cy="12" r="3.4" />
      <path d="M4 8V5.5A1.5 1.5 0 015.5 4H8M16 4h2.5A1.5 1.5 0 0120 5.5V8M20 16v2.5a1.5 1.5 0 01-1.5 1.5H16M8 20H5.5A1.5 1.5 0 014 18.5V16" />
      <circle cx="12" cy="12" r="3.4" />
    </>
  ),
  star: (
    <>
      <path className="d" d="M12 3.8l2.5 5.2 5.7.8-4.1 4 1 5.7L12 16.8 6.9 19.5l1-5.7-4.1-4 5.7-.8z" />
      <path d="M12 3.8l2.5 5.2 5.7.8-4.1 4 1 5.7L12 16.8 6.9 19.5l1-5.7-4.1-4 5.7-.8z" />
    </>
  ),
  layers: (
    <>
      <path className="d" d="M12 4l8.5 4.5L12 13 3.5 8.5z" />
      <path d="M12 4l8.5 4.5L12 13 3.5 8.5zM3.5 12.5L12 17l8.5-4.5M3.5 16L12 20.5 20.5 16" />
    </>
  ),
  redo: (
    <>
      <path className="d" d="M5 12a7 7 0 107-7H8z" />
      <path d="M8.5 3.5L5.5 6.5l3 3M5.5 6.5H13a7 7 0 11-7 7" />
    </>
  ),
  moon: (
    <>
      <path className="d" d="M19.5 14.5A8 8 0 019.5 4.5a8 8 0 1010 10z" />
      <path d="M19.5 14.5A8 8 0 019.5 4.5a8 8 0 1010 10z" />
    </>
  ),
  trophy: (
    <>
      <path className="d" d="M8 4h8v5a4 4 0 01-8 0z" />
      <path d="M8 4h8v5a4 4 0 01-8 0zM8 6H5v1.5A3 3 0 008 10.5M16 6h3v1.5a3 3 0 01-3 3M12 13v4M8.5 20h7M10 17h4" />
    </>
  ),
  spark: (
    <>
      <path className="d" d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z" />
      <path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8zM18.5 16.5v3M17 18h3" />
    </>
  ),
  music: (
    <>
      <circle className="d" cx="8" cy="17" r="2.7" />
      <circle cx="8" cy="17" r="2.7" />
      <circle cx="17" cy="15" r="2.7" />
      <path d="M10.7 17V6l9-2v11" />
    </>
  ),
  stop: (
    <>
      <rect className="d" x="6" y="6" width="12" height="12" rx="3" />
      <rect x="6" y="6" width="12" height="12" rx="3" />
    </>
  ),
  skip: <path d="M6 6l8 6-8 6zM17 6v12" />,
  warn: (
    <>
      <path className="d" d="M12 4l9 15.5H3z" />
      <path d="M12 4l9 15.5H3zM12 10v4.2M12 17v.2" />
    </>
  ),
  cross: (
    <>
      <circle className="d" cx="12" cy="12" r="8.5" />
      <path d="M9 9l6 6M15 9l-6 6" />
    </>
  ),
  grid: (
    <>
      <rect className="d" x="4" y="4" width="7" height="7" rx="1.8" />
      <rect x="4" y="4" width="7" height="7" rx="1.8" />
      <rect x="13" y="4" width="7" height="7" rx="1.8" />
      <rect x="4" y="13" width="7" height="7" rx="1.8" />
      <rect x="13" y="13" width="7" height="7" rx="1.8" />
    </>
  ),
  map: (
    <>
      <path className="d" d="M4 6.5l5-2 6 2 5-2v13l-5 2-6-2-5 2z" />
      <path d="M4 6.5l5-2 6 2 5-2v13l-5 2-6-2-5 2zM9 4.5v13M15 6.5v13" />
    </>
  ),
  wave: (
    <>
      <path d="M3 12c1.5-4 3-4 4.5 0s3 4 4.5 0 3-4 4.5 0 3 4 4.5 0" />
      <path className="d" d="M3 12c1.5-4 3-4 4.5 0s3 4 4.5 0 3-4 4.5 0 3 4 4.5 0V19H3z" />
    </>
  ),
  cake: (
    <>
      <path className="d" d="M4.5 19.5v-6.5h15v6.5z" />
      <path d="M4.5 19.5v-6.5h15v6.5zM3.5 19.5h17M4.5 15.5c2 1.6 3 1.6 5 0s3-1.6 5 0 3 1.6 5 0M8 13V9.5M12 13V8M16 13V9.5M8 7.6v.2M12 6v.2M16 7.6v.2" />
    </>
  ),
  balloon: (
    <>
      <path className="d" d="M12 3.5c3.4 0 5.5 2.600 5.500 5.800 0 3.400-2.600 6-5.500 7.200-2.900-1.200-5.500-3.800-5.500-7.200C6.500 6.100 8.600 3.500 12 3.500z" />
      <path d="M12 3.500c3.400 0 5.500 2.600 5.500 5.800 0 3.400-2.600 6-5.500 7.200-2.900-1.200-5.500-3.800-5.500-7.200C6.500 6.100 8.600 3.500 12 3.500zM10.700 17.200h2.600M12 17.500c-.8 1.300 1 2 0 3.500" />
    </>
  ),
  confetti: (
    <>
      <path className="d" d="M4 20l4.500-12 7.500 7.500z" />
      <path d="M4 20l4.500-12 7.500 7.500zM13 5.500l.8 1.700M18 9l1.700-.6M16.500 4l.2.2M20 13h.2M11 3l.2.2" />
    </>
  ),
  note: (
    <>
      <rect className="d" x="5" y="4" width="14" height="16" rx="2.4" />
      <rect x="5" y="4" width="14" height="16" rx="2.4" />
      <path d="M8.5 9h7M8.5 12.5h7M8.5 16h4" />
    </>
  ),
}

export type IconName = keyof typeof P

export default function Icon({ name, size = 20, className = '' }: { name: IconName; size?: number; className?: string }) {
  return (
    <svg className={`ico ${className}`} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      {P[name]}
    </svg>
  )
}

/* ---------- Subject emblems: one drawn mark per subject, not an emoji ---------- */

type Tone = { a: string; b: string }
const TONE: Record<string, Tone> = {
  'consumer-behaviour': { a: '#fbbf24', b: '#b45309' },
  'financial-management': { a: '#6ee7b7', b: '#047857' },
  'production-management': { a: '#fb923c', b: '#9a3412' },
  'sales-management': { a: '#a3e635', b: '#4d7c0f' },
  'digital-marketing': { a: '#38bdf8', b: '#0369a1' },
}

const MARK: Record<string, ReactNode> = {
  // a lens over a shopping handle: watching what people choose
  'consumer-behaviour': (
    <>
      <path d="M22 26v-4a10 10 0 0120 0v4" />
      <path d="M17 26h30l-2.4 22a4 4 0 01-4 3.5H23.4a4 4 0 01-4-3.5z" />
      <circle cx="32" cy="38" r="6" />
      <circle cx="32" cy="38" r="2" fill="currentColor" stroke="none" />
    </>
  ),
  // rising stepped bars with a coin on top
  'financial-management': (
    <>
      <path d="M14 50h36" />
      <path d="M17 50V38h8v12M28 50V30h8v20M39 50V22h8v28" />
      <circle cx="43" cy="13" r="5.5" />
      <path d="M43 10.5v5M41.2 12.2h3.6" />
    </>
  ),
  // a gear
  'production-management': (
    <>
      <circle cx="32" cy="32" r="6.5" />
      <path d="M32 12v6M32 46v6M12 32h6M46 32h6M17.9 17.9l4.2 4.2M41.9 41.9l4.2 4.2M17.9 46.1l4.2-4.2M41.9 22.1l4.2-4.2" />
      <circle cx="32" cy="32" r="14" />
    </>
  ),
  // a speech bubble with a rising arrow: persuading, and growing
  'sales-management': (
    <>
      <path d="M14 14h36a4 4 0 014 4v20a4 4 0 01-4 4H30l-10 9v-9h-6a4 4 0 01-4-4V18a4 4 0 014-4z" />
      <path d="M20 35l8-8 6 5 11-12" />
      <path d="M39 20h6v6" />
    </>
  ),
  // a browser window with a cursor arrow: clicks, search and the screen
  'digital-marketing': (
    <>
      <rect x="10" y="13" width="44" height="34" rx="5" />
      <path d="M10 22h44" />
      <circle cx="16" cy="17.5" r="0.8" fill="currentColor" />
      <circle cx="21" cy="17.5" r="0.8" fill="currentColor" />
      <path d="M28 30l14 6-6 2-2 6z" />
      <path d="M17 33h6M17 39h6" />
    </>
  ),
}

export function Emblem({ slug, size = 56 }: { slug: string; size?: number }) {
  const t = TONE[slug] ?? TONE['consumer-behaviour']
  const id = `em-${slug}`
  return (
    <svg className="emblem" width={size} height={size} viewBox="0 0 64 64" role="img" aria-hidden="true" focusable="false" style={{ color: t.a }}>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={t.a} stopOpacity=".28" />
          <stop offset="1" stopColor={t.b} stopOpacity=".12" />
        </linearGradient>
      </defs>
      <rect x="2" y="2" width="60" height="60" rx="18" fill={`url(#${id})`} stroke="currentColor" strokeOpacity=".55" strokeWidth="1.5" />
      <rect x="7" y="7" width="50" height="50" rx="14" fill="none" stroke="currentColor" strokeOpacity=".18" strokeDasharray="2 4" />
      <g fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
        {MARK[slug]}
      </g>
    </svg>
  )
}

/** Brand mark: an "A" whose crossbar is a crescent moon, with a spark. Used for the favicon, the laptop lid and the splash. */
export function BrandMark({ size = 40 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" role="img" aria-label="Astha's study desk" focusable="false">
      <defs>
        <linearGradient id="bm-bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#2a2d36" />
          <stop offset="1" stopColor="#0c0d10" />
        </linearGradient>
        <linearGradient id="bm-moon" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fde68a" />
          <stop offset="1" stopColor="#f59e0b" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="18" fill="url(#bm-bg)" />
      <path d="M17 50L32 13l15 37" fill="none" stroke="#f4f4f6" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M22.5 37.5a11 11 0 0019 0 9 9 0 01-19 0z" fill="url(#bm-moon)" />
      <path d="M49 12l1.5 3.5L54 17l-3.5 1.5L49 22l-1.5-3.5L44 17l3.5-1.5z" fill="#fde68a" />
    </svg>
  )
}
