import { useEffect, useRef, useState } from 'react'
import { EXPLAINERS } from './explainers'
import { Step } from './exkit'
import Icon from './Icon'

// An animated explainer: press Play and a voice reads each scene in English while the diagram builds up step by step.
// The voice is the browser's own speech (no downloads). If a device has no voice, the captions and timing still work.

let stopCurrent: (() => void) | null = null

const pickVoice = (): SpeechSynthesisVoice | undefined => {
  const v = window.speechSynthesis.getVoices()
  return v.find((x) => /^en[-_]IN/i.test(x.lang)) ?? v.find((x) => /^en[-_]GB/i.test(x.lang)) ?? v.find((x) => /^en/i.test(x.lang))
}

export default function Explainer({ id }: { id: string }) {
  const ex = EXPLAINERS[id]
  const [scene, setScene] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [started, setStarted] = useState(false)
  const [done, setDone] = useState(false)
  const [voiceOn, setVoiceOn] = useState(true)
  const stopRef = useRef<() => void>(() => {})
  const total = ex?.scenes.length ?? 0

  useEffect(() => {
    if (!ex || !playing) return undefined
    const text = ex.scenes[scene].say
    let finished = false
    const timers: number[] = []
    const advance = () => {
      if (finished) return
      finished = true
      timers.forEach(clearTimeout)
      if (scene + 1 < total) setScene(scene + 1)
      else {
        setPlaying(false)
        setDone(true)
      }
    }
    const words = text.split(/\s+/).length
    const silentMs = Math.max(4200, words * 360 + 1400)
    const synth = voiceOn && 'speechSynthesis' in window ? window.speechSynthesis : null
    const shownUntil = Date.now() + 4200 // every scene stays on screen a little, even when the voice is quick
    if (synth) {
      synth.cancel()
      const u = new SpeechSynthesisUtterance(text)
      u.lang = 'en-IN'
      const v = pickVoice()
      if (v) u.voice = v
      u.rate = 0.95
      let began = false
      u.onstart = () => {
        began = true
      }
      u.onend = () => timers.push(window.setTimeout(advance, Math.max(0, shownUntil - Date.now()) + 600))
      u.onerror = () => timers.push(window.setTimeout(advance, silentMs))
      synth.speak(u)
      // a device with no working voice never starts speaking: carry on in silence
      timers.push(
        window.setTimeout(() => {
          if (!began) {
            synth.cancel()
            timers.push(window.setTimeout(advance, silentMs))
          }
        }, 2500),
      )
      timers.push(window.setTimeout(advance, silentMs * 4 + 8000))
    } else timers.push(window.setTimeout(advance, silentMs))
    return () => {
      finished = true
      timers.forEach(clearTimeout)
      synth?.cancel()
    }
  }, [ex, playing, scene, voiceOn, total])

  useEffect(() => {
    stopRef.current = () => setPlaying(false)
  }, [])
  useEffect(
    () => () => {
      if (stopCurrent === stopRef.current) stopCurrent = null
    },
    [],
  )

  if (!ex) return null
  const play = (from: number) => {
    stopCurrent?.()
    stopCurrent = stopRef.current
    setScene(from)
    setDone(false)
    setStarted(true)
    setPlaying(true)
  }
  const Diagram = ex.Diagram
  return (
    <figure className={started ? 'exp on' : 'exp'}>
      <figcaption className="exp-head">
        <span className="exp-badge">
          <Icon name="bolt" size={15} /> Animated explainer
        </span>
        <b>{ex.title}</b>
      </figcaption>
      <div className="exp-stage">
        {started ? (
          <Step.Provider value={scene}>
            <svg viewBox="0 0 640 320" role="img" aria-label={ex.title}>
              <defs>
                <marker id={`ah-${id}`} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
                  <path d="M0 0L10 5L0 10z" fill="#e8eaf0" />
                </marker>
              </defs>
              <Diagram marker={`url(#ah-${id})`} />
            </svg>
          </Step.Provider>
        ) : (
          <button type="button" className="exp-poster" onClick={() => play(0)}>
            <span className="exp-big-play" aria-hidden>
              ▶
            </span>
            <span className="exp-poster-t">Play the animation with a voice-over</span>
            <span className="exp-poster-s">{total} short scenes · captions included</span>
          </button>
        )}
      </div>
      {started && (
        <>
          <p className="exp-cap" aria-live="polite">
            <span className="exp-n">
              {scene + 1}/{total}
            </span>{' '}
            {ex.scenes[scene].say}
          </p>
          <div className="exp-ctl">
            <button type="button" className="exp-b main" onClick={() => (playing ? setPlaying(false) : done ? play(0) : setPlaying(true))}>
              {playing ? '❚❚ Pause' : done ? '↻ Replay' : '▶ Resume'}
            </button>
            <button type="button" className="exp-b" onClick={() => setScene(Math.max(0, scene - 1))} disabled={scene === 0} aria-label="Previous scene">
              ◀ Back
            </button>
            <button type="button" className="exp-b" onClick={() => (scene + 1 < total ? setScene(scene + 1) : setDone(true))} disabled={scene + 1 >= total} aria-label="Next scene">
              Next ▶
            </button>
            <button type="button" className={voiceOn ? 'exp-b on' : 'exp-b'} aria-pressed={voiceOn} onClick={() => setVoiceOn(!voiceOn)}>
              {voiceOn ? 'Voice on' : 'Voice off'}
            </button>
            <span className="exp-dots" aria-hidden>
              {ex.scenes.map((_, i) => (
                <i key={i} className={i === scene ? 'on' : i < scene ? 'past' : ''} />
              ))}
            </span>
          </div>
        </>
      )}
    </figure>
  )
}
