import { Canvas } from '@react-three/fiber'
import { useEffect, useRef, useState } from 'react'
import Desk from './Desk'
import { CameraFit } from './Extras'
import { GooDefs, GooWipe } from './Goo'
import { setNightAudio, sfx, startAmbient, unlock } from './audio'
import SoundToggle from './SoundToggle'
import Splash from './Splash'
import Subjects from './Subjects'
import { useKolkata } from './theme'
import './index.css'

type Page = 'splash' | 'home' | 'subjects'

export default function App() {
  const [page, setPage] = useState<Page>('splash')
  const [wipe, setWipe] = useState<'in' | 'out' | null>(null)
  const target = useRef<Page>('home')
  const { night, greeting, time } = useKolkata()

  useEffect(() => {
    setNightAudio(night)
  }, [night])

  // The home (desk) screen never scrolls; the subjects page may.
  useEffect(() => {
    document.body.classList.toggle('no-scroll', page !== 'subjects')
    window.scrollTo(0, 0)
  }, [page])

  useEffect(() => {
    if (wipe === 'in') {
      const id = setTimeout(() => {
        setPage(target.current)
        sfx.whoosh(false)
        setWipe('out')
      }, 1300)
      return () => clearTimeout(id)
    }
    if (wipe === 'out') {
      const id = setTimeout(() => setWipe(null), 1300)
      return () => clearTimeout(id)
    }
  }, [wipe])

  /** Goo wipe to another page (or instant if the user prefers reduced motion). */
  const go = (to: Page) => {
    if (wipe) return
    unlock()
    if (to === 'subjects') sfx.chime()
    else if (page === 'splash') {
      sfx.bloop()
      startAmbient()
    }
    sfx.whoosh(true)
    target.current = to
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) setPage(to)
    else setWipe('in')
  }

  return (
    <>
      <GooDefs />
      <SoundToggle />
      {page === 'splash' && <Splash onStart={() => go('home')} disabled={wipe !== null} night={night} />}
      {page === 'home' && (
        <main className="hero">
          <div className="blob b1" />
          <div className="blob b2" />
          <div className="blob b3" />
          <div className="stage">
            <Canvas shadows camera={{ fov: 55, position: [0, 3, 8] }} dpr={[1, 2]}>
              <CameraFit />
              <Desk onOpen={() => go('subjects')} night={night} greeting={greeting.text} />
            </Canvas>
          </div>
          <div className="vignette" aria-hidden />
        </main>
      )}
      {page === 'subjects' && <Subjects onBack={() => go('home')} greeting={greeting} />}
      <div className="mode-chip">
        {night ? '🌙 Night mode' : '☀️ Morning mode'} · {time} IST
      </div>
      {wipe && <GooWipe phase={wipe} />}
    </>
  )
}
