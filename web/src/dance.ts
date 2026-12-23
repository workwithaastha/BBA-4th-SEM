import { useSyncExternalStore } from 'react'
import { startDanceTune } from './audio'

/** Shared dance floor: every pet reads the same beat clock so they all do the same steps together. */
export const BPM = 116
export const dance: { on: boolean; t0: number | null; seed: number } = { on: false, t0: null, seed: 1 }
const subs = new Set<() => void>()
let stop: (() => void) | null = null

export function toggleDance() {
  dance.on = !dance.on
  dance.t0 = null // the first pet frame stamps the start time
  dance.seed = Math.floor(Math.random() * 1e9)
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

/** Same steps for everybody: 16 beats = sway, side-steps with a spin, lean and bounce, wiggle and a big twirl. */
function unison(t: number): P {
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

/** The star turn: slow and graceful. Rise onto tiptoe, glide in an arc, a full pirouette, then a deep bow. */
function graceful(t: number): P {
  const b = (t * BPM) / 60
  const bar = b % 16
  const sway = Math.sin(b * Math.PI * 0.5)
  const p: P = { z: 0.3, y: 0.04 + 0.05 * (0.5 + 0.5 * Math.sin(b * Math.PI)), rz: sway * 0.16, sy: 1.04, sx: 0.98, sz: 0.98 }
  if (bar < 4) {
    // rise and drift
    p.x = 0.25 * Math.sin((bar / 4) * Math.PI)
    p.y = 0.05 + 0.12 * Math.sin((bar / 4) * Math.PI)
    p.ry = Math.sin(b * Math.PI * 0.5) * 0.4
  } else if (bar < 8) {
    // waltz glide in an arc across the floor
    const k = (bar - 4) / 4
    p.x = -0.35 + 0.7 * k
    p.z = 0.3 + 0.25 * Math.sin(k * Math.PI)
    p.ry = Math.sin(k * Math.PI) * -0.5
    p.rz = Math.sin(b * Math.PI) * 0.12
  } else if (bar < 12) {
    // two slow pirouettes, lifted
    const k = (bar - 8) / 4
    p.ry = ease(k) * Math.PI * 4
    p.y = 0.08 + 0.2 * Math.sin(k * Math.PI)
    p.sy = 1.08
    p.sx = 0.95
    p.sz = 0.95
    p.x = 0
  } else if (bar < 15) {
    // wave side to side
    p.x = 0.2 * Math.sin(b * Math.PI * 0.5)
    p.rz = -p.x * 1.1
    p.rx = Math.sin(b * Math.PI) * 0.08
  } else {
    // bow and rise
    const k = bar - 15
    p.rx = Math.sin(k * Math.PI) * 0.7
    p.y = 0.02
  }
  return p
}

/** Backup dancers clap along: small bounce on the beat, a squash-and-lean on every clap. */
function clap(t: number, look: number): P {
  const b = (t * BPM) / 60
  const f = b % 1
  const hop = Math.abs(Math.sin(f * Math.PI))
  const onClap = Math.pow(Math.max(0, Math.cos(((b % 2) - 1) * Math.PI)), 6) // peaks on beats 1,3,...
  return {
    y: hop * 0.05,
    rz: Math.sin((b + look * 0.5) * Math.PI * 0.5) * 0.1,
    rx: -0.1 * onClap,
    sx: 1 + 0.08 * onClap,
    sy: 1 - 0.08 * onClap,
    sz: 1 + 0.08 * onClap,
  }
}

type Move = (t: number, look: number) => P
/** A small kit of different moves for the mixed show. */
const MOVES: Move[] = [
  // big jumps
  (t) => {
    const b = (t * BPM) / 60
    const f = b % 2
    return { y: Math.sin((f / 2) * Math.PI) * 0.45, sy: 1 + 0.06 * Math.sin((f / 2) * Math.PI), sx: 0.97 }
  },
  // spin and spin back
  (t) => {
    const b = (t * BPM) / 60
    return { ry: ease((b % 4) / 4) * Math.PI * 2 * (Math.floor(b / 4) % 2 ? -1 : 1), y: Math.abs(Math.sin(b * Math.PI)) * 0.08 }
  },
  // shimmy
  (t) => {
    const b = (t * BPM) / 60
    return { rz: Math.sin(b * Math.PI * 4) * 0.28, x: Math.sin(b * Math.PI * 2) * 0.05, y: Math.abs(Math.sin(b * Math.PI * 2)) * 0.05 }
  },
  // bow and rise (head-bang nod)
  (t) => {
    const b = (t * BPM) / 60
    return { rx: Math.sin(b * Math.PI) * 0.4, y: Math.abs(Math.sin(b * Math.PI)) * 0.06 }
  },
  // side shuffle
  (t) => {
    const b = (t * BPM) / 60
    const x = 0.28 * Math.sin(b * Math.PI * 0.5)
    return { x, rz: -x * 1.2, y: Math.abs(Math.sin(b * Math.PI)) * 0.07, ry: Math.sin(b * Math.PI * 0.5) * 0.5 }
  },
  // stomp
  (t) => {
    const b = (t * BPM) / 60
    const k = Math.pow(Math.abs(Math.sin(b * Math.PI)), 6)
    return { sy: 1 - 0.18 * k, sx: 1 + 0.1 * k, sz: 1 + 0.1 * k, y: (1 - k) * 0.1, rz: Math.sin(b * Math.PI * 0.5) * 0.08 }
  },
]

/** Cheap deterministic hash in [0,1) so every pet works out the same show without talking to each other. */
const hash = (a: number, b: number, c = 0) => {
  let h = (a ^ Math.imul(b + 1, 0x9e3779b1) ^ Math.imul(c + 7, 0x85ebca6b)) >>> 0
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d) >>> 0
  h = Math.imul(h ^ (h >>> 12), 0x297a2d39) >>> 0
  return ((h ^ (h >>> 15)) >>> 0) / 4294967296
}

const CAST = 6
const SEG_BEATS = 32 // a new show every 32 beats (about 16 seconds)
type Show = 'unison' | 'solo' | 'duo' | 'trio' | 'mixed' | 'wave'
const SHOWS: Show[] = ['solo', 'duo', 'trio', 'mixed', 'wave']

/** Half of all shows are everybody dancing the same steps; the rest are solos, pairs, trios and mixed-up moves. */
export function showFor(seg: number): Show {
  const h = hash(dance.seed, seg)
  if (h < 0.5) return 'unison'
  return SHOWS[Math.floor(((h - 0.5) / 0.5) * SHOWS.length) % SHOWS.length]
}

export function dancePose(t: number, look = 0): P {
  const b = (t * BPM) / 60
  const seg = Math.floor(b / SEG_BEATS)
  const show = showFor(seg)
  if (show === 'unison') return unison(t)
  // this pet's rank in a fresh shuffle for this show: rank 0 is the star
  const mine = hash(dance.seed, seg, look + 100)
  let rank = 0
  for (let i = 0; i < CAST; i++) if (i !== look && hash(dance.seed, seg, i + 100) < mine) rank++
  const lead = show === 'solo' ? 1 : show === 'duo' ? 2 : show === 'trio' ? 3 : 0
  if (lead) return rank < lead ? (lead === 1 ? graceful(t) : mirrored(rank, t)) : clap(t, look)
  if (show === 'wave') {
    const f = (((b - look * 0.7) % 8) + 8) % 8
    const up = f < 2 ? Math.sin((f / 2) * Math.PI) : 0
    return { y: up * 0.5, sy: 1 + 0.08 * up, rz: Math.sin(b * Math.PI * 0.5) * 0.06 }
  }
  // mixed: everybody does their own move, swapping every 8 beats
  const slot = Math.floor(b / 8)
  return MOVES[Math.floor(hash(dance.seed, seg * 8 + slot, look) * MOVES.length)](t, look)
}

/** Pairs and trios dance the same graceful steps, mirrored left and right and a half beat apart. */
function mirrored(rank: number, t: number): P {
  const p = graceful(t - rank * 0.12)
  if (rank % 2 === 1) {
    if (p.x != null) p.x = -p.x
    if (p.rz != null) p.rz = -p.rz
    if (p.ry != null) p.ry = -p.ry
  }
  p.z = (p.z ?? 0) * 0.55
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
