import { Canvas } from '@react-three/fiber'
import { useRef } from 'react'
import Desk from './Desk'
import { CameraFit } from './Extras'
import './index.css'

const subjects = [
  { code: 'BBA N 401', name: 'Consumer Behaviour', emoji: '🛍️', ready: false },
  { code: 'BBA N 402', name: 'Financial Management', emoji: '💰', ready: false },
  { code: 'BBA N 403', name: 'Production Management', emoji: '🏭', ready: true },
  { code: 'BBA N 404', name: 'Sales Management', emoji: '🤝', ready: false },
]

export default function App() {
  const mouse = useRef<[number, number]>([0, 0])
  return (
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
        <div className="wrap">
          <section className="copy">
            <p className="tag">Allen House Business School, Kanpur · CSJMU</p>
            <h1>
              Astha&apos;s <span>BBA</span>
              <br />
              4th Semester
            </h1>
            <p className="sub">Notes, MCQs and Q&amp;A for every subject. Tap the cuties on the desk!</p>
            <a className="cta" href="#subjects">
              Start studying ↓
            </a>
          </section>
          <div className="stage">
            <Canvas camera={{ fov: 40, position: [0, 3, 8] }} dpr={[1, 2]} style={{ touchAction: 'pan-y' }}>
              <CameraFit />
              <Desk mouse={mouse} />
            </Canvas>
          </div>
        </div>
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
  )
}
