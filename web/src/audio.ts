/**
 * Most sounds are synthesised with the Web Audio API. The six pets also have short recorded sounds
 * (public/sounds/*.mp3, credits in public/sounds/CREDITS.md) that fall back to the synthesised ones until loaded.
 * The AudioContext is created/resumed on the first user gesture (browser autoplay rules).
 */
type Filter = [BiquadFilterType, number, number?]
type Opts = { type?: OscillatorType; vol?: number; to?: number; at?: number; attack?: number; vib?: number; filter?: Filter }

let ctx: AudioContext | null = null
let master: GainNode | null = null
let muted = typeof localStorage !== 'undefined' && localStorage.getItem('muted') === '1'
let _night = false
export const setNightAudio = (n: boolean) => { _night = n; void _night }

export const isMuted = () => muted

export function unlock() {
  if (!ctx) {
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    if (!Ctor) return
    ctx = new Ctor()
    master = ctx.createGain()
    master.gain.value = muted ? 0 : 0.7
    master.connect(ctx.destination)
  }
  if (ctx.state === 'suspended') void ctx.resume()
}

export function setMuted(m: boolean, remember = true) {
  muted = m
  if (remember) localStorage.setItem('muted', m ? '1' : '0')
  window.dispatchEvent(new Event('mutechange'))
  if (m) {
    if ('speechSynthesis' in window) window.speechSynthesis.cancel()
    master?.gain.setTargetAtTime(0, ctx?.currentTime ?? 0, 0.05)
  } else {
    unlock()
    master?.gain.setTargetAtTime(0.7, ctx?.currentTime ?? 0, 0.05)
  }
}

if (typeof window !== 'undefined') {
  window.addEventListener('pointerdown', unlock)
  window.addEventListener('keydown', unlock)
  document.addEventListener('visibilitychange', () => {
    if (!ctx) return
    if (document.hidden) void ctx.suspend()
    else void ctx.resume()
  })
}

function tone(freq: number, dur: number, o: Opts = {}) {
  if (!ctx || !master || muted) return
  const t0 = ctx.currentTime + (o.at ?? 0)
  const osc = ctx.createOscillator()
  const g = ctx.createGain()
  osc.type = o.type ?? 'sine'
  osc.frequency.setValueAtTime(freq, t0)
  if (o.to) osc.frequency.exponentialRampToValueAtTime(o.to, t0 + dur)
  if (o.vib) {
    const lfo = ctx.createOscillator()
    const lg = ctx.createGain()
    lfo.frequency.value = 7
    lg.gain.value = o.vib
    lfo.connect(lg)
    lg.connect(osc.frequency)
    lfo.start(t0)
    lfo.stop(t0 + dur + 0.05)
  }
  g.gain.setValueAtTime(0.0001, t0)
  g.gain.exponentialRampToValueAtTime(o.vol ?? 0.2, t0 + (o.attack ?? 0.01))
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur)
  if (o.filter) {
    const f = ctx.createBiquadFilter()
    f.type = o.filter[0]
    f.frequency.value = o.filter[1]
    f.Q.value = o.filter[2] ?? 1
    osc.connect(f)
    f.connect(g)
  } else {
    osc.connect(g)
  }
  g.connect(master)
  osc.start(t0)
  osc.stop(t0 + dur + 0.05)
}

function noise(dur: number, vol: number, filter: [BiquadFilterType, number, number], at = 0) {
  if (!ctx || !master || muted) return
  const t0 = ctx.currentTime + at
  const buf = ctx.createBuffer(1, Math.max(1, Math.floor(ctx.sampleRate * dur)), ctx.sampleRate)
  const d = buf.getChannelData(0)
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
  const src = ctx.createBufferSource()
  src.buffer = buf
  const f = ctx.createBiquadFilter()
  f.type = filter[0]
  f.frequency.setValueAtTime(filter[1], t0)
  f.frequency.exponentialRampToValueAtTime(filter[2], t0 + dur)
  f.Q.value = 1.2
  const g = ctx.createGain()
  g.gain.setValueAtTime(0.0001, t0)
  g.gain.exponentialRampToValueAtTime(vol, t0 + dur * 0.3)
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur)
  src.connect(f)
  f.connect(g)
  g.connect(master)
  src.start(t0)
}

const bank = new Map<string, AudioBuffer | 'loading' | 'failed'>()
function loadSample(name: string) {
  if (!ctx || bank.has(name)) return
  bank.set(name, 'loading')
  fetch(`${import.meta.env.BASE_URL}sounds/${name}.mp3`)
    .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(String(r.status)))))
    .then((b) => ctx!.decodeAudioData(b))
    .then((buf) => bank.set(name, buf))
    .catch(() => bank.set(name, 'failed'))
}
/** Plays a recorded sample; the synthesised fallback plays if it is not loaded yet (or failed to load). */
function sample(name: string, fallback: () => void, vol = 0.9) {
  unlock()
  if (muted || !ctx || !master) return
  const buf = bank.get(name)
  if (!buf || typeof buf === 'string') {
    loadSample(name)
    fallback()
    return
  }
  const src = ctx.createBufferSource()
  const g = ctx.createGain()
  g.gain.value = vol
  src.buffer = buf
  src.connect(g)
  g.connect(master)
  src.start()
}
/** Starts downloading the pet sounds (call once the pets are on screen and the audio is unlocked). */
export const preloadPetSounds = () => {
  unlock()
  ;['mochi', 'honey', 'pebble', 'rexy', 'biscuit', 'bao'].forEach(loadSample)
}

export const sfx = {
  tick: () => tone(1300, 0.04, { type: 'square', vol: 0.03 }),
  bloop: () => {
    tone(280, 0.18, { to: 640, vol: 0.25 })
    tone(420, 0.14, { to: 900, at: 0.08, vol: 0.18 })
  },
  /** Goo wipe: rising whoosh when covering, falling when revealing. */
  whoosh: (rising = true) => noise(1.1, 0.3, ['bandpass', rising ? 250 : 2200, rising ? 2200 : 250]),
  pop: () => {
    noise(0.09, 0.2, ['highpass', 1800, 900])
    tone(900, 0.12, { to: 200, vol: 0.12 })
  },
  chime: () => [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, 0.7, { type: 'triangle', vol: 0.16, at: i * 0.09 })),
  sparkle: () => {
    for (let i = 0; i < 5; i++) tone(1400 + Math.random() * 1400, 0.25, { vol: 0.1, at: i * 0.07 })
  },
  correct: () => {
    tone(660, 0.18, { type: 'triangle', vol: 0.18 })
    tone(880, 0.3, { type: 'triangle', vol: 0.18, at: 0.12 })
  },
  wrong: () => tone(220, 0.35, { type: 'sine', to: 150, vol: 0.2 }),
  // pets
  boing: () => {
    tone(180, 0.45, { to: 480, vol: 0.28, vib: 25 })
    tone(1200, 0.14, { type: 'triangle', to: 1800, vol: 0.12, at: 0.35 })
  },
  aww: () => {
    tone(620, 0.4, { type: 'triangle', to: 560, vol: 0.2 })
    tone(500, 0.6, { type: 'triangle', to: 440, vol: 0.2, at: 0.28 })
  },
  slide: () => {
    tone(350, 1.0, { to: 1700, vol: 0.2 })
    tone(1700, 0.6, { to: 300, vol: 0.18, at: 1.0 })
  },
  roar: () => {
    tone(110, 1.2, { type: 'sawtooth', to: 55, vol: 0.28, vib: 12, filter: ['lowpass', 650] })
    noise(1.0, 0.22, ['lowpass', 900, 300])
  },
  meow: () => {
    tone(480, 0.25, { type: 'sawtooth', to: 850, vol: 0.16, filter: ['bandpass', 1200, 3] })
    tone(850, 0.45, { type: 'sawtooth', to: 420, vol: 0.16, at: 0.25, filter: ['bandpass', 1000, 3] })
  },
  /** "Happy Birthday" on a music box, then a little fanfare. */
  birthday: () => {
    // [semitones from C5, beats]
    const song: [number, number][] = [
      [0, 0.75], [0, 0.25], [2, 1], [0, 1], [5, 1], [4, 2],
      [0, 0.75], [0, 0.25], [2, 1], [0, 1], [7, 1], [5, 2],
      [0, 0.75], [0, 0.25], [12, 1], [9, 1], [5, 1], [4, 1], [2, 2],
      [10, 0.75], [10, 0.25], [9, 1], [5, 1], [7, 1], [5, 2],
    ]
    let t = 0
    for (const [s, b] of song) {
      const f = 523.25 * Math.pow(2, s / 12)
      tone(f, 0.7, { type: 'triangle', vol: 0.16, at: t })
      tone(f * 2, 0.4, { type: 'sine', vol: 0.05, at: t })
      t += b * 0.42
    }
    ;[523.25, 659.25, 783.99, 1046.5].forEach((f) => tone(f, 1.4, { type: 'triangle', vol: 0.1, at: t + 0.1 }))
  },
  /** Pebble sprinting: quick pitter-patter steps with a happy chirp at each end. */
  run: () => {
    tone(900, 0.12, { type: 'triangle', to: 1300, vol: 0.12 })
    for (let i = 0; i < 16; i++) {
      tone(i % 2 ? 620 : 820, 0.06, { type: 'triangle', vol: 0.1, at: 0.15 + i * 0.13 })
      noise(0.04, 0.12, ['highpass', 2500, 1500], 0.15 + i * 0.13)
    }
    tone(1300, 0.2, { type: 'triangle', to: 900, vol: 0.12, at: 1.2 })
    tone(1000, 0.25, { type: 'triangle', to: 1500, vol: 0.12, at: 2.3 })
  },
  slurp: () => {
    tone(500, 0.5, { type: 'sine', to: 1100, vol: 0.12, vib: 22 })
    tone(900, 0.25, { type: 'triangle', to: 500, vol: 0.1, at: 0.5 })
    tone(1250, 0.2, { type: 'sine', vol: 0.08, at: 0.75 })
  },
  inflate: () => {
    tone(260, 1.1, { type: 'sawtooth', to: 880, vol: 0.07, vib: 16, filter: ['lowpass', 1300] })
    noise(1.1, 0.12, ['bandpass', 700, 1800])
  },
  blow: () => {
    noise(0.7, 0.3, ['bandpass', 1800, 500])
  },
  munch: () => {
    for (let i = 0; i < 3; i++) {
      noise(0.07, 0.25, ['bandpass', 2400, 900], i * 0.14)
      tone(240 - i * 20, 0.08, { type: 'square', vol: 0.05, at: i * 0.14 })
    }
    tone(700, 0.2, { type: 'triangle', to: 1000, vol: 0.14, at: 0.5 })
  },
  // butterflies: each one has its own little tune
  petal: () => [1046.5, 1318.5, 1568, 2093].forEach((f, i) => tone(f, 0.35, { type: 'sine', vol: 0.1, at: i * 0.07 })),
  misty: () => [1760, 1396.9, 1174.7, 880].forEach((f, i) => tone(f, 0.5, { type: 'triangle', vol: 0.1, at: i * 0.1 })),
  sunny: () => {
    tone(784, 0.14, { type: 'square', vol: 0.05 })
    tone(1175, 0.14, { type: 'square', vol: 0.05, at: 0.12 })
    tone(988, 0.14, { type: 'square', vol: 0.05, at: 0.24 })
    tone(1568, 0.3, { type: 'square', vol: 0.05, at: 0.36 })
  },
}

type Babble = { type: OscillatorType; base: number; semis: number[]; dur: number; gap: number; glide: number; vol: number; filter?: Filter; vib?: number }
/** Every friend has its own "voice": the pitch, timbre, speed and glide of its little babble. */
const BABBLE: Record<string, Babble> = {
  Mochi: { type: 'triangle', base: 980, semis: [0, 2, 4, 7, 9, 12], dur: 0.07, gap: 0.075, glide: 1.25, vol: 0.13 },
  Honey: { type: 'triangle', base: 330, semis: [0, 2, 4, 5, 7], dur: 0.16, gap: 0.17, glide: 0.92, vol: 0.2, vib: 6 },
  Pebble: { type: 'square', base: 720, semis: [0, 3, 5, 7, 10, 12], dur: 0.06, gap: 0.07, glide: 1.1, vol: 0.06, filter: ['bandpass', 1400, 2] },
  Rexy: { type: 'sawtooth', base: 150, semis: [0, 2, 3, 5, 7], dur: 0.2, gap: 0.2, glide: 0.88, vol: 0.2, filter: ['lowpass', 520], vib: 14 },
  Bao: { type: 'sine', base: 430, semis: [0, 2, 4, 7, 9], dur: 0.12, gap: 0.13, glide: 0.8, vol: 0.24 },
  Biscuit: { type: 'sawtooth', base: 520, semis: [0, 2, 5, 7, 9], dur: 0.17, gap: 0.19, glide: 1.45, vol: 0.09, filter: ['bandpass', 1500, 2.5] },
  Petal: { type: 'sine', base: 2000, semis: [0, 2, 4, 7, 9, 12], dur: 0.045, gap: 0.055, glide: 1.1, vol: 0.09 },
  Misty: { type: 'sine', base: 1250, semis: [0, 2, 5, 7, 9], dur: 0.11, gap: 0.12, glide: 0.97, vol: 0.11, vib: 4 },
  Cactus: { type: 'triangle', base: 520, semis: [0, 3, 5, 8, 10], dur: 0.09, gap: 0.1, glide: 1.15, vol: 0.14, filter: ['bandpass', 1800, 1.5] },
  Chai: { type: 'sine', base: 392, semis: [0, 2, 4, 7, 9], dur: 0.14, gap: 0.15, glide: 0.9, vol: 0.2, vib: 5 },
  Sunny: { type: 'square', base: 1050, semis: [0, 4, 7, 12, 7, 4], dur: 0.065, gap: 0.085, glide: 1.0, vol: 0.045 },
}

/** Animal-Crossing style babble: one blip per couple of letters, so every animal "says" its line in its own voice. */
export function babble(name: string, text: string) {
  const v = BABBLE[name]
  if (!v || muted) return
  unlock()
  const clean = text.replace(/[\p{Extended_Pictographic}\u200d\ufe0f~]/gu, '').trim()
  const letters = clean.replace(/[^a-zA-Z?!]/g, '')
  if (!letters) return
  const count = Math.min(Math.max(Math.round(letters.length / 2.2), 4), 26)
  const gap = Math.min(v.gap, 3 / count)
  for (let i = 0; i < count; i++) {
    const ch = letters.charCodeAt(Math.floor((i / count) * letters.length))
    const semi = v.semis[ch % v.semis.length]
    let f = v.base * Math.pow(2, semi / 12)
    const last = i >= count - 2
    if (last && clean.endsWith('?')) f *= 1.35
    if (last && clean.endsWith('!')) f *= 1.15
    const accent = i % 4 === 0 ? 1.25 : 1
    tone(f, v.dur, { type: v.type, vol: v.vol * accent, to: f * v.glide, at: i * gap, attack: 0.012, filter: v.filter, vib: v.vib })
  }
}

/** Pets "talk": a squeaky cartoon voice from the browser's speech engine. Honours the mute button. */
export function speak(text: string, pitch = 1.6, rate = 1.05) {
  if (muted || typeof window === 'undefined' || !('speechSynthesis' in window)) return
  const clean = text.replace(/[\p{Extended_Pictographic}\u200d\ufe0f~]/gu, '').replace(/\s+/g, ' ').trim()
  if (!clean) return
  const u = new SpeechSynthesisUtterance(clean)
  const voices = window.speechSynthesis.getVoices()
  u.voice = voices.find((v) => v.lang === 'en-IN') ?? voices.find((v) => v.lang.startsWith('en')) ?? null
  u.lang = u.voice?.lang ?? 'en-IN'
  u.pitch = pitch
  u.rate = rate
  u.volume = 0.9
  window.speechSynthesis.cancel()
  window.speechSynthesis.speak(u)
}

let windOn = false
/** Soft looping wind outside the window; it swells and fades in slow gusts (same rhythm idea as the curtains). */
export function startWind() {
  if (windOn || !ctx || !master) return
  windOn = true
  const len = ctx.sampleRate * 3
  const buf = ctx.createBuffer(1, len, ctx.sampleRate)
  const d = buf.getChannelData(0)
  let last = 0
  for (let i = 0; i < len; i++) {
    last = last * 0.97 + (Math.random() * 2 - 1) * 0.03 // brown-ish noise, soft and low
    d[i] = last * 6
  }
  const src = ctx.createBufferSource()
  src.buffer = buf
  src.loop = true
  const f = ctx.createBiquadFilter()
  f.type = 'bandpass'
  f.frequency.value = 450
  f.Q.value = 0.6
  const g = ctx.createGain()
  g.gain.value = 0.0001
  src.connect(f)
  f.connect(g)
  g.connect(master)
  src.start()
  const gustStep = () => {
    if (!ctx) return
    const now = ctx.currentTime
    const peak = 0.02 + Math.random() * 0.05
    const up = 1.5 + Math.random() * 1.5
    g.gain.cancelScheduledValues(now)
    g.gain.setTargetAtTime(peak, now, up / 3)
    f.frequency.setTargetAtTime(350 + peak * 8000, now, up / 3)
    g.gain.setTargetAtTime(0.006, now + up, 1.2)
    f.frequency.setTargetAtTime(300, now + up, 1.2)
    window.setTimeout(gustStep, (up + 2.5 + Math.random() * 3) * 1000)
  }
  gustStep()
}

/** Starts the quiet room ambience (soft wind only, no music) after the first click. */
export function startAmbient() {
  startWind()
}

/** Upbeat synth loop for the dance party: kick, clap, hats, bass and a cheerful pentatonic tune (16 beats). */
export function startDanceTune(bpm: number): () => void {
  unlock()
  if (!ctx) return () => {}
  const c = ctx
  const eighth = 60 / bpm / 2
  const scale = [523.25, 587.33, 659.25, 783.99, 880, 1046.5]
  const mel = [
    [0, -1, 2, -1, 3, 2, 0, -1],
    [4, -1, 3, -1, 2, 0, 2, -1],
    [0, -1, 2, -1, 3, 5, 4, -1],
    [3, 2, 0, 2, 0, -1, -1, -1],
  ].flat()
  const bass = [130.81, 110, 87.31, 98]
  let next = c.currentTime + 0.06
  let step = 0
  const play = (s: number, at: number) => {
    const bar = Math.floor(s / 8) % 4
    if (s % 2 === 0) {
      tone(150, 0.14, { at, to: 42, type: 'sine', vol: 0.55, attack: 0.004 }) // kick
      tone(bass[bar], 0.34, { at, type: 'triangle', vol: 0.3 })
    } else {
      noise(0.04, 0.06, ['highpass', 7000, 9000], at) // hat
      tone(bass[bar] * 2, 0.12, { at, type: 'triangle', vol: 0.12 })
    }
    if (s % 4 === 2) noise(0.14, 0.2, ['bandpass', 2200, 1500], at) // clap
    const n = mel[s % 32]
    if (n >= 0) {
      tone(scale[n], 0.22, { at, type: 'square', vol: 0.07, filter: ['lowpass', 2600], attack: 0.006 })
      tone(scale[n] * 2, 0.16, { at, type: 'sine', vol: 0.05 })
    }
  }
  const id = window.setInterval(() => {
    while (next < c.currentTime + 0.3) {
      play(step, Math.max(0, next - c.currentTime))
      next += eighth
      step = (step + 1) % 32
    }
  }, 60)
  return () => window.clearInterval(id)
}

/** Christmas instrumental for the garden: music-box carols (Jingle Bells, then We Wish You a Merry Christmas) with soft bass
 *  and sleigh bells, looping gently. Both tunes are traditional and in the public domain; they are played by synthesis only.
 *  It follows the speaker button like every other sound. Returns a stop function. */
export function startXmasTune(): () => void {
  unlock()
  if (!ctx) return () => {}
  const c = ctx
  const N = (semi: number) => 523.25 * Math.pow(2, semi / 12) // semitones above C5
  const K: Record<string, number> = { G3: -17, C4: -12, D4: -10, E4: -8, F4: -7, G4: -5, A4: -3, B4: -1, C5: 0, D5: 2, E5: 4, F5: 5, G5: 7, C: 0, D: 2, E: 4, F: 5, G: 7 }
  type Ev = { t: number; kind: 'm' | 'b' | 'bell'; f: number; d: number }
  const song = (bpm: number, mel: [string, number][], chords: number[], beatsPerBar: number, bells: boolean) => {
    const spb = 60 / bpm
    const ev: Ev[] = []
    let b = 0
    for (const [n, d] of mel) {
      if (n !== '-') ev.push({ t: b * spb, kind: 'm', f: N(K[n]), d: d * spb * 1.15 })
      b += d
    }
    const total = b
    chords.forEach((root, i) => {
      const f = 130.81 * Math.pow(2, root / 12) // C3-based root
      ev.push({ t: i * beatsPerBar * spb, kind: 'b', f, d: beatsPerBar * spb * 0.9 })
      if (beatsPerBar === 4) ev.push({ t: (i * beatsPerBar + 2) * spb, kind: 'b', f: f * 1.5, d: spb * 1.6 })
    })
    if (bells) for (let k = 0; k < total * 2; k++) ev.push({ t: (k / 2) * spb, kind: 'bell', f: k % 2 ? 0.6 : 1, d: 0 })
    return { ev, len: (total + 2) * spb }
  }
  // Jingle Bells (chorus twice), key of C
  const jb: [string, number][] = []
  const A = (s: string, d: number) => jb.push([s, d])
  for (let rep = 0; rep < 2; rep++) {
    A('E', 1); A('E', 1); A('E', 2); A('E', 1); A('E', 1); A('E', 2)
    A('E', 1); A('G', 1); A('C', 1.5); A('D', 0.5); A('E', 4)
    A('F', 1); A('F', 1); A('F', 1.5); A('F', 0.5)
    A('F', 1); A('E', 1); A('E', 1); A('E', 0.5); A('E', 0.5)
    if (rep === 0) { A('E', 1); A('D', 1); A('D', 1); A('E', 1); A('D', 2); A('G', 2) }
    else { A('G', 1); A('G', 1); A('F', 1); A('D', 1); A('C', 4) }
  }
  const jbChords = [0, 0, 0, 0, 5, 0, 0, 7, 0, 0, 0, 0, 5, 0, 7, 0].map((r) => (r === 5 ? -7 : r === 7 ? -5 : 0))
  // We Wish You a Merry Christmas, 3/4
  const ww: [string, number][] = [
    ['G4', 1],
    ['C5', 1], ['C5', 0.5], ['D5', 0.5], ['C5', 0.5], ['B4', 0.5],
    ['A4', 1], ['A4', 1], ['A4', 1],
    ['D5', 1], ['D5', 0.5], ['E5', 0.5], ['D5', 0.5], ['C5', 0.5],
    ['B4', 1], ['G4', 1], ['G4', 1],
    ['E5', 1], ['E5', 0.5], ['F5', 0.5], ['E5', 0.5], ['D5', 0.5],
    ['C5', 1], ['A4', 1], ['G4', 0.5], ['G4', 0.5],
    ['A4', 1], ['D5', 1], ['B4', 1],
    ['C5', 3],
  ]
  const wwChords = [0, -7, -3, -5, 0, -7, -5, 0].map((r) => r) // C, F, A-ish, G... kept simple and soft
  const s1 = song(104, jb, jbChords, 4, true)
  const s2 = song(96, ww, wwChords, 3, false)
  const events: Ev[] = [...s1.ev, ...s2.ev.map((e) => ({ ...e, t: e.t + s1.len }))].sort((a, b) => a.t - b.t)
  const loop = s1.len + s2.len + 3
  let t0 = c.currentTime + 0.3
  let i = 0
  const play = (e: Ev, at: number) => {
    if (e.kind === 'm') {
      tone(e.f, Math.min(1.4, Math.max(0.35, e.d + 0.5)), { at, type: 'triangle', vol: 0.12, attack: 0.004 })
      tone(e.f * 2, 0.5, { at, type: 'sine', vol: 0.04 })
      tone(e.f * 3, 0.25, { at, type: 'sine', vol: 0.012 })
    } else if (e.kind === 'b') {
      tone(e.f, Math.min(2.2, e.d + 0.3), { at, type: 'sine', vol: 0.09, attack: 0.02 })
    } else {
      noise(0.07, 0.03 * e.f, ['highpass', 6500, 7500], at)
    }
  }
  const id = window.setInterval(() => {
    while (i < events.length && t0 + events[i].t < c.currentTime + 0.35) {
      play(events[i], Math.max(0, t0 + events[i].t - c.currentTime))
      i++
    }
    if (i >= events.length) {
      i = 0
      t0 += loop
    }
  }, 70)
  return () => window.clearInterval(id)
}

/** What each pet says when tapped: a real recording, with the old synthesised sound as the fallback. */
export const petSfx = {
  mochi: () => sample('mochi', sfx.boing, 0.6),
  honey: () => sample('honey', sfx.aww, 0.9),
  pebble: () => sample('pebble', sfx.run, 1),
  rexy: () => sample('rexy', sfx.roar, 0.8),
  biscuit: () => sample('biscuit', sfx.meow, 1),
  bao: () => sample('bao', sfx.munch, 0.55),
}
