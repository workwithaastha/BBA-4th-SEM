import { lazy, Suspense, useRef } from 'react'
import { GooButton } from './Goo'

// the 3D scene (three.js) is large, so the page and its button show first and the scene fades in behind them
const SplashScene = lazy(() => import('./SplashScene'))

export default function Splash({ onStart, disabled, night }: { onStart: () => void; disabled: boolean; night: boolean }) {
  const mouse = useRef<[number, number]>([0, 0])
  return (
    <main
      className="splash"
      onPointerMove={(e) => {
        mouse.current = [(e.clientX / window.innerWidth) * 2 - 1, (e.clientY / window.innerHeight) * 2 - 1]
      }}
    >
      <Suspense fallback={null}>
        <SplashScene mouse={mouse} night={night} />
      </Suspense>
      <div className="start">
        <GooButton onClick={onStart} disabled={disabled}>
          Click to start
        </GooButton>
      </div>
    </main>
  )
}
