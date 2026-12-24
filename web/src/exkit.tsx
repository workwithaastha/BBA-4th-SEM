import { createContext, useContext } from 'react'
import type { CSSProperties, ReactNode } from 'react'

// Building blocks for the animated explainers. Every piece belongs to a "step" (a scene number).
// While the scene being narrated is that step, the piece animates in; once the story has moved on it stays still;
// before its step it is not drawn at all.

export const Step = createContext(0)
const useCls = (step: number, anim: string, until?: number) => {
  const cur = useContext(Step)
  if (cur < step || (until !== undefined && cur > until)) return null
  return cur === step ? `ex-a ${anim}` : 'ex-s'
}
const dly = (d = 0) => ({ '--d': `${d}s` }) as CSSProperties

export const COL = { a: '#ffb454', b: '#5eead4', c: '#ff8f7a', d: '#a3e635', e: '#f0abfc', ink: '#e8eaf0', dim: '#9aa0ad', box: '#23252d' }

type G = { step: number; until?: number; d?: number; children: ReactNode }
/** Fades and slides up. */
export const Fade = ({ step, until, d, children }: G) => {
  const c = useCls(step, 'ex-fade', until)
  return c ? (
    <g className={c} style={dly(d)}>
      {children}
    </g>
  ) : null
}
/** Pops in from its centre. */
export const Pop = ({ step, until, d, children }: G) => {
  const c = useCls(step, 'ex-pop', until)
  return c ? (
    <g className={c} style={dly(d)}>
      {children}
    </g>
  ) : null
}
/** Pulses for as long as its scene is the current one. */
export const Pulse = ({ step, until, children }: { step: number; until?: number; children: ReactNode }) => {
  const cur = useContext(Step)
  if (until !== undefined && cur > until) return null
  return cur < step ? null : <g className={cur === step ? 'ex-pulse' : undefined}>{children}</g>
}

export const Txt = ({ step, until, d, x, y, children, size = 15, anchor = 'middle', fill = COL.ink, weight = 700 }: { step: number; until?: number; d?: number; x: number; y: number; children: ReactNode; size?: number; anchor?: 'start' | 'middle' | 'end'; fill?: string; weight?: number }) => (
  <Fade step={step} until={until} d={d}>
    <text x={x} y={y} textAnchor={anchor} fontSize={size} fontWeight={weight} fill={fill}>
      {children}
    </text>
  </Fade>
)

export const Box = ({ step, until, d, x, y, w, h, text, sub, color = COL.a, size = 15 }: { step: number; until?: number; d?: number; x: number; y: number; w: number; h: number; text: string; sub?: string; color?: string; size?: number }) => (
  <Pop step={step} until={until} d={d}>
    <rect x={x} y={y} width={w} height={h} rx={12} fill={COL.box} stroke={color} strokeWidth={2} />
    <text x={x + w / 2} y={y + h / 2 + (sub ? -2 : 5)} textAnchor="middle" fontSize={size} fontWeight={800} fill={COL.ink}>
      {text}
    </text>
    {sub && (
      <text x={x + w / 2} y={y + h / 2 + 15} textAnchor="middle" fontSize={11.5} fill={COL.dim}>
        {sub}
      </text>
    )}
  </Pop>
)

/** A line or curve that draws itself. Dashed lines fade in instead (a dash pattern cannot be drawn progressively). */
export const Draw = ({ step, until, d, path, color = COL.ink, width = 2.5, dash, marker, glow }: { step: number; until?: number; d?: number; path: string; color?: string; width?: number; dash?: string; marker?: string; glow?: boolean }) => {
  const c = useCls(step, dash ? 'ex-fade' : 'ex-draw', until)
  if (!c) return null
  return (
    <g className={glow ? 'ex-glow' : undefined}>
      <path d={path} className={c} style={dly(d)} pathLength={dash ? undefined : 1} fill="none" stroke={color} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={dash} markerEnd={marker} />
    </g>
  )
}
export const Arrow = ({ step, until, d, x1, y1, x2, y2, marker, color = COL.ink, dash }: { step: number; until?: number; d?: number; x1: number; y1: number; x2: number; y2: number; marker: string; color?: string; dash?: string }) => (
  <Draw step={step} until={until} d={d} path={`M${x1} ${y1}L${x2} ${y2}`} color={color} marker={marker} dash={dash} />
)

export const Dot = ({ step, d, x, y, r = 6, color = COL.a }: { step: number; d?: number; x: number; y: number; r?: number; color?: string }) => (
  <Pop step={step} d={d}>
    <circle cx={x} cy={y} r={r} fill={color} stroke="#0b0b0e" strokeWidth={2} />
  </Pop>
)

/** A dot that travels along a path again and again while its scene is current. */
export const Mover = ({ step, until, path, color = COL.b, dur = 3 }: { step: number; until?: number; path: string; color?: string; dur?: number }) => {
  const cur = useContext(Step)
  if (cur < step || (until !== undefined && cur > until)) return null
  return (
    <circle r={7} fill={color} stroke="#0b0b0e" strokeWidth={2}>
      <animateMotion dur={`${dur}s`} repeatCount="indefinite" path={path} />
    </circle>
  )
}

export const Spin = ({ step, x, y, r = 22, color = COL.a }: { step: number; x: number; y: number; r?: number; color?: string }) => {
  const cur = useContext(Step)
  if (cur < step) return null
  const teeth = Array.from({ length: 8 }, (_, i) => (i * Math.PI) / 4)
  return (
    <g transform={`translate(${x} ${y})`}>
      <g className="ex-spin">
        <circle r={r} fill="none" stroke={color} strokeWidth={5} />
        <circle r={r * 0.35} fill={color} />
        {teeth.map((a, i) => (
          <line key={i} x1={Math.cos(a) * r} y1={Math.sin(a) * r} x2={Math.cos(a) * (r + 8)} y2={Math.sin(a) * (r + 8)} stroke={color} strokeWidth={7} strokeLinecap="round" />
        ))}
      </g>
    </g>
  )
}

/** Build an SVG path from points. */
export const poly = (pts: [number, number][]) => pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join('')
