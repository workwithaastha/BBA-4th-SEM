import { Canvas } from '@react-three/fiber'
import { useEffect, useRef, useState } from 'react'
import Desk from './Desk'
import Garden from './Garden'
import { CameraFit } from './Extras'
import { GooDefs, GooWipe } from './Goo'
import { setNightAudio, sfx, startAmbient, unlock } from './audio'
import { useSpecial } from './special'
import SoundToggle from './SoundToggle'
import Surprise from './Surprise'
import Splash from './Splash'
import Subjects from './Subjects'
import SubjectPage from './SubjectPage'
import { useKolkata } from './theme'
import type { Last } from './store'

import './index.css'

type Page = 'splash' | 'home' | 'subjects' | 'subject' | 'garden'

export default function App() {
  const [page, setPage] = useState<Page>('splash')
  const [wipe, setWipe] = useState<'in' | 'out' | null>(null)
  const [slug, setSlug] = useState('')
  const target = useRef<Page>('home')
  const targetSlug = useRef('')
  const targetResume = useRef<Last | undefined>(undefined)
  const [resume, setResume] = useState<Last | undefined>()
  const { night, greeting, time } = useKolkata()
  const special = useSpecial()
  const [zoom, setZoom] = useState(false)

  useEffect(() => {
    setNightAudio(night)
  }, [night])

  // The home (desk) screen never scrolls; the subjects page may.
  useEffect(() => {
    document.body.classList.toggle('no-scroll', page === 'splash' || page === 'home' || page === 'garden')
    window.scrollTo(0, 0)
  }, [page])

  useEffect(() => {
    if (wipe === 'in') {
      const id = setTimeout(() => {
        setPage(target.current)
        setSlug(targetSlug.current)
        setResume(targetResume.current)
        sfx.whoosh(false)
        setWipe('out')
        setZoom(false)
      }, 1300)
      return () => clearTimeout(id)
    }
    if (wipe === 'out') {
      const id = setTimeout(() => setWipe(null), 1300)
      return () => clearTimeout(id)
    }
  }, [wipe])

  /** Goo wipe to another page (or instant if the user prefers reduced motion). */
  const go = (to: Page, subject = '', from?: Last) => {
    if (wipe) return
    unlock()
    targetSlug.current = subject
    targetResume.current = from
    if (to === 'garden') {
      setZoom(true)
      sfx.sparkle()
    } else if (to === 'subjects' || to === 'subject') sfx.chime()
    else if (page === 'splash') {
      sfx.bloop()
      startAmbient()
    }
    sfx.whoosh(true)
    target.current = to
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setPage(to)
      setSlug(subject)
      setResume(from)
    }
    else setWipe('in')
  }

  return (
    <>
      <GooDefs />
      <SoundToggle />
      {page === 'splash' && <Splash onStart={() => go('home')} disabled={wipe !== null} night={night} />}
      {page === 'home' && (
        <main className={zoom ? 'hero zoom' : 'hero'}>
          <div className="blob b1" />
          <div className="blob b2" />
          <div className="blob b3" />
          <div className="stage">
            <Canvas shadows camera={{ fov: 55, position: [0, 3, 8] }} dpr={[1, 2]}>
              <CameraFit />
              <Desk onOpen={() => go('subjects')} onGarden={() => go('garden')} night={night} greeting={special ? 'Happy Birthday Astha 🎂' : greeting.text} party={special} />
            </Canvas>
          </div>
          <div className="vignette" aria-hidden />
        </main>
      )}
      {page === 'garden' && <Garden onBack={() => go('home')} />}
      {page === 'subjects' && <Subjects onBack={() => go('home')} onOpen={(sl, from) => go('subject', sl, from)} greeting={greeting} />}
      {page === 'subject' && <SubjectPage key={slug + (resume ? 'r' : '')} slug={slug} resume={resume} onBack={() => go('subjects')} />}
      <div className="mode-chip">🕒 {time} IST</div>
      <Surprise active={special} ready={page !== 'splash'} />
      {wipe && <GooWipe phase={wipe} />}
    </>
  )
}
