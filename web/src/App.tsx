import { Canvas } from '@react-three/fiber'
import { useEffect, useRef, useState } from 'react'
import Desk from './Desk'
import { CameraFit } from './Extras'
import { GooDefs, GooWipe } from './Goo'
import Splash from './Splash'
import './index.css'

const subjects = [
  { code: 'BBA N 401', name: 'Consumer Behaviour', emoji: '🛍️', ready: false },
  { code: 'BBA N 402', name: 'Financial Management', emoji: '💰', ready: false },
  { code: 'BBA N 403', name: 'Production Management', emoji: '🏭', ready: true },
  { code: 'BBA N 404', name: 'Sales Management', emoji: '🤝', ready: false },
]

type Phase = 'splash' | 'in' | 'out' | 'done'

export default function App() {
  const mouse = useRef<[number, number]>([0, 0])
  const [phase, setPhase] = useState<Phase>('splash')
  const entered = phase === 'out' || phase === 'done'

  useEffect(() => {
    if (phase === 'in') {
      const id = setTimeout(() => {
        window.scrollTo(0, 0)
        setPhase('out')
      }, 1300)
      return () => clearTimeout(id)
    }
    if (phase === 'out') {
      const id = setTimeout(() => setPhase('done'), 1300)
      return () => clearTimeout(id)
    }
  }, [phase])

  const start = () => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) setPhase('done')
    else setPhase('in')
  }

  return (
    <>
      <GooDefs />
      {!entered && <Splash onStart={start} disabled={phase !== 'splash'} />}
      {entered && (
        <>
          <main
            className="hero"
            onPointerMove={(e) => {
              mouse.current = [
                (e.clientX / window.innerWidth) * 2 - 1,
                (e.clientY / window.innerHeight) * 2 - 1,
              ]
            }}
          >
            <div className="blob b1" />
            <div className="blob b2" />
            <div className="blob b3" />
            <div className="stage">
              <Canvas shadows camera={{ fov: 40, position: [0, 3, 8] }} dpr={[1, 2]} style={{ touchAction: 'pan-y' }}>
                <CameraFit />
                <Desk mouse={mouse} />
              </Canvas>
            </div>
            <div className="vignette" aria-hidden />
            <a className="down" href="#subjects" aria-label="Scroll to subjects">
              ↓
            </a>
          </main>
          <section id="subjects" className="subjects">
            <div className="wrap col">
              <h2>Semester 4 subjects</h2>
              <div className="cards">
                {subjects.map((s) => (
                  <article key={s.code} className="card">
                    <span className="emoji">{s.emoji}</span>
                    <small>{s.code}</small>
                    <h3>{s.name}</h3>
                    <span className={s.ready ? 'badge ok' : 'badge'}>{s.ready ? 'Notes ready' : 'Coming soon'}</span>
                  </article>
                ))}
              </div>
            </div>
          </section>
        </>
      )}
      {(phase === 'in' || phase === 'out') && <GooWipe phase={phase} />}
    </>
  )
}
