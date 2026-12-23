import { Canvas } from '@react-three/fiber'
import { useRef } from 'react'
import Desk from './Desk'
import './index.css'

export default function App() {
  const mouse = useRef<[number, number]>([0, 0])
  return (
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
      <Canvas className="scene" camera={{ position: [0, 3.2, 7.5], fov: 40 }} dpr={[1, 2]}>
        <Desk mouse={mouse} />
      </Canvas>
      <section className="copy">
        <p className="tag">Allen House Business School, Kanpur · CSJMU</p>
        <h1>
          Astha&apos;s <span>BBA</span>
          <br />
          4th Semester
        </h1>
        <p className="sub">Notes, MCQs and Q&amp;A for every subject. One subject at a time.</p>
        <a className="cta" href="#subjects">
          Start studying ↓
        </a>
      </section>
      <section id="subjects" className="soon">
        <h2>Subjects coming soon</h2>
        <p>Syllabus research in progress.</p>
      </section>
    </main>
  )
}
