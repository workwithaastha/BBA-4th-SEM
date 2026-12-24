import { useEffect, useState } from 'react'
import { sfx } from './audio'
import { addPomo } from './store'
import { toast } from './toast'
import Icon from './Icon'

const MODES = [
  { label: '25 / 5', focus: 25 * 60, rest: 5 * 60 },
  { label: '50 / 10', focus: 50 * 60, rest: 10 * 60 },
]

/** Pomodoro timer shown in focus mode: a focus round, then a short break, again and again. Each finished focus round is saved. */
export default function Pomodoro() {
  const [mode, setMode] = useState(0)
  const [phase, setPhase] = useState<'focus' | 'rest'>('focus')
  const [left, setLeft] = useState(MODES[0].focus)
  const [run, setRun] = useState(true)
  const [rounds, setRounds] = useState(0)
  const M = MODES[mode]

  useEffect(() => {
    if (!run) return undefined
    const id = setInterval(() => setLeft((l) => l - 1), 1000)
    return () => clearInterval(id)
  }, [run])

  useEffect(() => {
    if (left > 0) return
    if (phase === 'focus') {
      addPomo()
      setRounds((r) => r + 1)
      toast(`Round done! Take a ${M.rest / 60} minute break, you earned it.`)
      sfx.chime()
      setPhase('rest')
      setLeft(M.rest)
    } else {
      toast('Break over. Ready for the next round, Astha?')
      sfx.sparkle()
      setPhase('focus')
      setLeft(M.focus)
    }
  }, [left, phase, M])

  const total = phase === 'focus' ? M.focus : M.rest
  const frac = Math.max(0, Math.min(1, left / total))
  const R = 34
  const C = 2 * Math.PI * R
  const mm = String(Math.floor(left / 60)).padStart(2, '0')
  const ss = String(left % 60).padStart(2, '0')
  const pick = () => {
    const n = (mode + 1) % MODES.length
    setMode(n)
    setPhase('focus')
    setLeft(MODES[n].focus)
    setRun(true)
  }
  return (
    <aside className={phase === 'focus' ? 'pomo' : 'pomo rest'} aria-label="Pomodoro timer">
      <svg viewBox="0 0 80 80" width="84" height="84" aria-hidden>
        <circle cx="40" cy="40" r={R} className="pomo-track" />
        <circle cx="40" cy="40" r={R} className="pomo-arc" strokeDasharray={C} strokeDashoffset={C * (1 - frac)} transform="rotate(-90 40 40)" />
        <text x="40" y="45" textAnchor="middle" className="pomo-time">
          {mm}:{ss}
        </text>
      </svg>
      <div className="pomo-side">
        <b>{phase === 'focus' ? 'Focus round' : 'Break time'}</b>
        <span>
          {rounds} round{rounds === 1 ? '' : 's'} done
        </span>
        <div className="pomo-btns">
          <button onClick={() => setRun((r) => !r)} aria-label={run ? 'Pause' : 'Resume'}>
            <Icon name={run ? 'stop' : 'skip'} size={15} />
          </button>
          <button onClick={() => setLeft(0)} aria-label="Skip to the next phase">
            <Icon name="skip" size={15} />
          </button>
          <button onClick={pick} title="Change round length">
            {M.label}
          </button>
        </div>
      </div>
    </aside>
  )
}
