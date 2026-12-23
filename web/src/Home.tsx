import { Canvas } from '@react-three/fiber'
import { PerformanceMonitor } from '@react-three/drei'
import { useState } from 'react'
import Desk from './Desk'
import { CameraFit } from './Extras'
import { setLite, useLite } from './perf'

/** The 3D desk page. Lives in its own chunk so the rest of the site never pays for three.js. */
export default function Home(props: { onOpen: () => void; onGarden: () => void; night: boolean; greeting: string; party: boolean; zoom: boolean }) {
  const lite = useLite()
  const [dpr, setDpr] = useState(lite ? 1 : 1.5)
  const { zoom, ...desk } = props
  return (
    <main className={zoom ? 'hero zoom' : 'hero'}>
      <div className="blob b1" />
      <div className="blob b2" />
      <div className="blob b3" />
      <div className="stage">
        <Canvas shadows={!lite} camera={{ fov: 55, position: [0, 3, 8] }} dpr={Math.min(dpr, lite ? 1 : 1.5)}>
          <PerformanceMonitor onDecline={() => setDpr(1)} onFallback={() => setLite(true)} flipflops={2} />
          <CameraFit />
          <Desk {...desk} />
        </Canvas>
      </div>
      <div className="vignette" aria-hidden />
    </main>
  )
}
