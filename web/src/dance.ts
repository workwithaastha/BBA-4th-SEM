import { useSyncExternalStore } from 'react'
import { startDanceTune } from './audio'

/** Shared dance floor: every pet reads the same beat clock so they all do the same steps together. */
export const BPM = 116
export const dance: { on: boolean; t0: number | null } = { on: false, t0: null }
const subs = new Set<() => void>()
let stop: (() => void) | null = null

export function toggleDance() {
  dance.on = !dance.on
  dance.t0 = null // the first pet frame stamps the start time
  stop?.()
  stop = dance.on ? startDanceTune(BPM) : null
  subs.forEach((f) => f())
}
export const useDancing = () =>
  useSyncExternalStore(
    (cb) => {
      subs.add(cb)
      return () => subs.delete(cb)
    },
    () => dance.on,
  )

type P = { x?: number; y?: number; z?: number; rx?: number; ry?: number; rz?: number; sx?: number; sy?: number; sz?: number }
const ease = (k: number) => (k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2)

/** The choreography: 16 beats = sway, side-steps with a spin, lean and bounce, wiggle and a big twirl. */
export function dancePose(t: number): P {
  const b = (t * BPM) / 60
  const bar = b % 16
  const f = b % 1
  const hop = Math.abs(Math.sin(f * Math.PI))
  const land = Math.pow(1 - hop, 4)
  const p: P = { y: hop * 0.15, sy: 1 - 0.11 * land, sx: 1 + 0.05 * land, sz: 1 + 0.05 * land }
  if (bar < 4) {
    p.rz = Math.sin(b * Math.PI) * 0.2
  } else if (bar < 8) {
    p.x = 0.2 * Math.sin(((bar - 4) / 4) * Math.PI * 2)
    p.rz = -(p.x ?? 0) * 0.9
    if (bar >= 7) p.ry = ease(bar - 7) * Math.PI * 2
  } else if (bar < 12) {
    p.rx = Math.sin(b * Math.PI) * 0.2
    p.rz = Math.sin(b * Math.PI * 0.5) * 0.12
  } else {
    p.rz = Math.sin(b * Math.PI * 2) * 0.24
    p.y = hop * 0.2
    if (bar >= 15) {
      p.ry = ease(bar - 15) * Math.PI * 4
      p.y = Math.sin((bar - 15) * Math.PI) * 0.4
    }
  }
  return p
}

export const mixPose = (a: P, d: P, k: number): P => {
  const out: P = {}
  const keys: (keyof P)[] = ['x', 'y', 'z', 'rx', 'ry', 'rz', 'sx', 'sy', 'sz']
  for (const key of keys) {
    const base = key.startsWith('s') ? 1 : 0
    const av = a[key] ?? base
    const dv = d[key] ?? base
    out[key] = av + (dv - av) * k
  }
  return out
}
