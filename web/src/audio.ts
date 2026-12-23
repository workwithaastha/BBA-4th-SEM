/**
 * All sounds are synthesised with the Web Audio API (no audio files, no network).
 * The AudioContext is created/resumed on the first user gesture (browser autoplay rules).
 */
type Filter = [BiquadFilterType, number, number?]
type Opts = { type?: OscillatorType; vol?: number; to?: number; at?: number; attack?: number; vib?: number; filter?: Filter }

let ctx: AudioContext | null = null
let master: GainNode | null = null
let muted = typeof localStorage !== 'undefined' && localStorage.getItem('muted') === '1'
let ambientOn = false
let night = false
export const setNightAudio = (n: boolean) => { night = n }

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

export function setMuted(m: boolean) {
  muted = m
  localStorage.setItem('muted', m ? '1' : '0')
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

/** Soft music-box lullaby (random C-major pentatonic notes), starts after the first click. */
export function startAmbient() {
  if (ambientOn) return
  ambientOn = true
  const scale = [523.25, 587.33, 659.25, 783.99, 880, 1046.5]
  const bass = [130.81, 164.81, 196]
  let n = 0
  const step = () => {
    if (!ambientOn) return
    const f = scale[Math.floor(Math.random() * scale.length)] * (night ? 0.5 : 1)
    tone(f, 1.6, { type: 'triangle', vol: 0.05 })
    tone(f * 2, 0.8, { type: 'sine', vol: 0.015 })
    if (n++ % 4 === 0) tone(bass[Math.floor(Math.random() * bass.length)], 2.2, { type: 'sine', vol: 0.06 })
    setTimeout(step, (450 + Math.random() * 450) * (night ? 1.7 : 1))
  }
  step()
}
