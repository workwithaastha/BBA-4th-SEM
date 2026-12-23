import { useEffect, useRef, useState } from 'react'
import { sfx } from './audio'
import { burst } from './Extras'
import { party } from './special'
import Icon from './Icon'

const WISHES = [
  'May every page you read turn into marks you are proud of',
  'May your year be full of love, laughter and little victories',
  'You make ordinary days feel like celebrations',
  'May every exam feel as easy as a Sunday morning',
  'The world is brighter with you in it',
  'Dream big, Astha. You are going to shine so bright',
]

type P = { x: number; y: number; vx: number; vy: number; life: number; max: number; hue: number; kind: 'spark' | 'conf'; rot: number; vr: number; w: number }

/** Full-screen fireworks and falling confetti on a canvas. `boost` bumps to launch a big volley. */
function Sky({ boost }: { boost: number }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const parts = useRef<P[]>([])
  const volley = useRef<() => void>(() => {})
  useEffect(() => {
    const cv = ref.current!
    const g = cv.getContext('2d')!
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    const fit = () => {
      cv.width = innerWidth * dpr
      cv.height = innerHeight * dpr
    }
    fit()
    addEventListener('resize', fit)
    const rocket = (x = Math.random() * innerWidth, y = innerHeight * (0.12 + Math.random() * 0.4)) => {
      const hue = Math.random() * 360
      for (let i = 0; i < 46; i++) {
        const a = (i / 46) * Math.PI * 2
        const sp = 1.2 + Math.random() * 3.4
        parts.current.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0, max: 70 + Math.random() * 30, hue: hue + Math.random() * 40, kind: 'spark', rot: 0, vr: 0, w: 2 })
      }
    }
    const confetti = (n: number, top = true) => {
      for (let i = 0; i < n; i++) {
        parts.current.push({
          x: Math.random() * innerWidth, y: top ? -10 : Math.random() * innerHeight * 0.5, vx: (Math.random() - 0.5) * 1.6, vy: 1 + Math.random() * 2.2,
          life: 0, max: 400, hue: Math.random() * 360, kind: 'conf', rot: Math.random() * 6, vr: (Math.random() - 0.5) * 0.3, w: 5 + Math.random() * 6,
        })
      }
    }
    volley.current = () => {
      for (let i = 0; i < 6; i++) setTimeout(() => rocket(), i * 140)
      confetti(120, false)
    }
    confetti(80, false)
    let raf = 0
    let n = 0
    const tick = () => {
      n++
      if (n % 55 === 0) rocket()
      if (n % 6 === 0) confetti(2)
      g.setTransform(dpr, 0, 0, dpr, 0, 0)
      g.clearRect(0, 0, innerWidth, innerHeight)
      parts.current = parts.current.filter((p) => p.life < p.max && p.y < innerHeight + 20)
      for (const p of parts.current) {
        p.life++
        p.x += p.vx
        p.y += p.vy
        if (p.kind === 'spark') {
          p.vy += 0.045
          p.vx *= 0.985
          g.fillStyle = `hsla(${p.hue},100%,${65 + 20 * (1 - p.life / p.max)}%,${1 - p.life / p.max})`
          g.beginPath()
          g.arc(p.x, p.y, p.w * (1 - p.life / p.max) + 0.5, 0, 6.3)
          g.fill()
        } else {
          p.rot += p.vr
          p.vx += Math.sin(p.life * 0.05) * 0.01
          g.save()
          g.translate(p.x, p.y)
          g.rotate(p.rot)
          g.fillStyle = `hsl(${p.hue},90%,65%)`
          g.fillRect(-p.w / 2, -p.w / 4, p.w, p.w / 2)
          g.restore()
        }
      }
      raf = requestAnimationFrame(tick)
    }
    tick()
    return () => {
      cancelAnimationFrame(raf)
      removeEventListener('resize', fit)
    }
  }, [])
  useEffect(() => {
    if (boost) volley.current()
  }, [boost])
  return <canvas ref={ref} className="bd-sky" aria-hidden />
}

/** Listens to the microphone and calls onBlow when it hears a steady puff of air. Returns a stop function. */
async function listenBlow(onBlow: () => void): Promise<() => void> {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
  const ac = new AudioContext()
  const an = ac.createAnalyser()
  an.fftSize = 512
  ac.createMediaStreamSource(stream).connect(an)
  const buf = new Uint8Array(an.fftSize)
  let loud = 0
  let done = false
  const stop = () => {
    if (done) return
    done = true
    clearInterval(id)
    stream.getTracks().forEach((t) => t.stop())
    void ac.close()
  }
  const id = setInterval(() => {
    an.getByteTimeDomainData(buf)
    let sum = 0
    for (const v of buf) sum += ((v - 128) / 128) ** 2
    const rms = Math.sqrt(sum / buf.length)
    loud = rms > 0.1 ? loud + 1 : Math.max(0, loud - 1)
    if (loud >= 6) {
      stop()
      onBlow()
    }
  }, 50)
  return stop
}

function Cake({ blown }: { blown: boolean }) {
  const candles = [92, 121, 150, 179, 208]
  const colors = ['#74c0fc', '#ffd43b', '#ff8787', '#69db7c', '#da77f2']
  return (
    <svg viewBox="0 0 300 250" className={`bd-cake ${blown ? 'blown' : ''}`} role="img" aria-label="Birthday cake">
      <defs>
        <linearGradient id="bdA" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#6b3a22" /><stop offset="1" stopColor="#3a1d10" /></linearGradient>
        <linearGradient id="bdB" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#7b452a" /><stop offset="1" stopColor="#4a2514" /></linearGradient>
        <radialGradient id="bdF" cx="50%" cy="70%" r="60%"><stop offset="0" stopColor="#fff7c2" /><stop offset="0.5" stopColor="#ffc53d" /><stop offset="1" stopColor="#ff7a1a" /></radialGradient>
      </defs>
      <ellipse cx="150" cy="232" rx="125" ry="14" fill="#000" opacity="0.18" />
      <ellipse cx="150" cy="222" rx="118" ry="14" fill="#f4d58d" opacity="0.95" />
      <rect x="40" y="184" width="220" height="8" fill="#e6c79a" />
      <rect x="72" y="136" width="156" height="6" fill="#e6c79a" />
      <rect x="40" y="150" width="220" height="72" rx="16" fill="url(#bdA)" />
      <path d="M40 166 q14 22 28 0 q14 26 28 0 q14 22 28 0 q14 26 28 0 q14 22 28 0 q14 26 28 0 q14 22 28 0 q14 22 28 0 V150 H40Z" fill="#1f0e06" />
      <rect x="72" y="104" width="156" height="52" rx="14" fill="url(#bdB)" />
      <path d="M72 118 q13 20 26 0 q13 24 26 0 q13 20 26 0 q13 24 26 0 q13 20 26 0 q13 24 26 0 V104 H72Z" fill="#1f0e06" />
      {[60, 100, 140, 180, 220].map((x, i) => <circle key={x} cx={x} cy={196 + (i % 2) * 8} r="5" fill={colors[i]} />)}
      {candles.map((x, i) => (
        <g key={x}>
          <rect x={x - 5} y="68" width="10" height="38" rx="3" fill="#5b2e17" />
          {[74, 86, 98].map((yy) => <rect key={yy} x={x - 5} y={yy} width="10" height="4" fill={i % 2 ? '#f4d58d' : '#fff3df'} />)}
          <g transform={`translate(${x} 62)`}>
            <g className="bd-flame" style={{ animationDelay: `${i * 0.17}s` }}>
              <ellipse cx="0" cy="-8" rx="9" ry="16" fill="#ffc53d" opacity="0.25" />
              <path d="M0 -26 C8 -14 7 -2 0 0 C-7 -2 -8 -14 0 -26Z" fill="url(#bdF)" />
            </g>
          </g>
          <circle className="bd-smoke" cx={x} cy="56" r="4" fill="#fff" />
        </g>
      ))}
    </svg>
  )
}

export default function Surprise({ active, ready }: { active: boolean; ready: boolean }) {
  const [open, setOpen] = useState(false)
  const [blown, setBlown] = useState(false)
  const [boost, setBoost] = useState(0)
  const [wish, setWish] = useState(0)
  const [mic, setMic] = useState<'off' | 'on' | 'fail'>('off')
  const stopMic = useRef<() => void>(() => {})
  const seen = useRef(sessionStorage.getItem('b-seen') === '1')
  useEffect(() => () => stopMic.current(), [])

  useEffect(() => {
    if (active && ready && !seen.current && !open) {
      setOpen(true)
      setBlown(false)
      const id = setTimeout(() => sfx.birthday(), 700)
      return () => clearTimeout(id)
    }
  }, [active, ready, open])

  useEffect(() => {
    if (!open) return
    const id = setInterval(() => setWish((w) => (w + 1) % WISHES.length), 3600)
    return () => clearInterval(id)
  }, [open])

  if (!active || !ready) return null

  const blow = () => {
    if (blown) return
    stopMic.current()
    setMic('off')
    sfx.blow()
    sfx.sparkle()
    setBlown(true)
    setBoost((b) => b + 1)
    party.cheer()
  }
  const useMic = async () => {
    try {
      setMic('on')
      stopMic.current = await listenBlow(blow)
    } catch {
      setMic('fail')
    }
  }
  const close = () => {
    seen.current = true
    sessionStorage.setItem('b-seen', '1')
    sfx.chime()
    setOpen(false)
    for (let i = 0; i < 6; i++) setTimeout(() => burst([-3 + i * 1.2, 1.2 + (i % 3) * 0.5, 0.5]), i * 160)
  }
  const replay = () => {
    setBlown(false)
    setOpen(true)
    sfx.birthday()
  }

  if (!open) {
    const confetti = () => {
      sfx.sparkle()
      for (let i = 0; i < 7; i++) setTimeout(() => burst([-3 + Math.random() * 6, 1 + Math.random() * 1.8, Math.random() * 1.5]), i * 120)
    }
    return (
      <div className="bd-bar" role="toolbar" aria-label="Party">
        <button onClick={replay} title="Cake and wish"><Icon name="cake" size={26} /><small>Cake</small></button>
        <button onClick={() => party.balloon()} title="Blow a balloon"><Icon name="balloon" size={26} /><small>Balloon</small></button>
        <button onClick={confetti} title="Confetti"><Icon name="confetti" size={26} /><small>Confetti</small></button>
        <button onClick={() => sfx.birthday()} title="Birthday song"><Icon name="music" size={26} /><small>Song</small></button>
      </div>
    )
  }

  return (
    <div className="bd" role="dialog" aria-label="Happy Birthday">
      <Sky boost={boost} />
      {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
        <span key={i} className={`bd-float bln c${i % 4}`} style={{ left: `${6 + i * 12}%`, animationDelay: `${i * 0.9}s`, animationDuration: `${9 + (i % 4) * 2}s` }} aria-hidden />
      ))}
      <div className="bd-card">
        <div className="bd-stars" aria-hidden>✦ · ✧ · ✦</div>
        <h1 className="bd-title">Happy Birthday,<br />Astha!</h1>
        <Cake blown={blown} />
        <p className="bd-wish" key={blown ? 'done' : wish}>{blown ? 'Your wish will come true. I will make sure of it.' : WISHES[wish]}</p>
        {!blown ? (
          <>
            <button className="bd-btn" onClick={blow}>Make a wish &amp; blow the candles</button>
            <button className="bd-mic" onClick={useMic} disabled={mic === 'on'}>
              {mic === 'on' ? 'Listening… blow into your mic!' : mic === 'fail' ? 'Mic not available, just tap the button' : 'Or blow for real into your mic'}
            </button>
          </>
        ) : (
          <button className="bd-btn go" onClick={close}>Open your surprise</button>
        )}
        <small className="bd-sign">made with love, just for you</small>
      </div>
    </div>
  )
}
