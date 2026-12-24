import { Canvas } from '@react-three/fiber'
import { PerformanceMonitor } from '@react-three/drei'
import { useEffect, useState } from 'react'
import Desk from './Desk'
import { CameraFit } from './Extras'
import { dance, toggleDance, useDancing } from './dance'
import { setLite, useLite } from './perf'
import Icon from './Icon'

/** The 3D desk page. Lives in its own chunk so the rest of the site never pays for three.js. */
export default function Home(props: { onOpen: () => void; onGarden: () => void; night: boolean; greeting: string; party: boolean; zoom: boolean }) {
  const lite = useLite()
  const dancing = useDancing()
  useEffect(() => () => { if (dance.on) toggleDance() }, []) // stop the party when leaving the room
  const [dpr, setDpr] = useState(lite ? 1 : Math.min(window.devicePixelRatio || 1, 2))
  const { zoom, ...desk } = props
  return (
    <main className={zoom ? 'hero zoom' : 'hero'}>
      <div className="blob b1" />
      <div className="blob b2" />
      <div className="blob b3" />
      <div className="stage">
        <Canvas shadows={!lite} camera={{ fov: 55, position: [0, 3, 8] }} dpr={Math.min(dpr, lite ? 1 : 2)}>
          <PerformanceMonitor onDecline={() => setDpr(1)} onFallback={() => setLite(true)} flipflops={2} />
          <CameraFit />
          <Desk {...desk} />
        </Canvas>
      </div>
      <button className={dancing ? 'dance-btn on' : 'dance-btn'} onClick={toggleDance} title="Start a dance show">
        <span className="i-row">{dancing ? <><Icon name="stop" size={17} /> Stop the party</> : <><Icon name="music" size={17} /> Dance party</>}</span>
      </button>
      <div className="vignette" aria-hidden />
    </main>
  )
}
