import { Suspense, useEffect, useRef, useState } from 'react'
import { GooDefs, GooWipe } from './Goo'
import { isMuted, setMuted, setNightAudio, sfx, startAmbient, unlock } from './audio'
import { useSpecial } from './special'
import SoundToggle from './SoundToggle'
import Toasts from './Toasts'
import { lazyPage } from './perf'
import { useKolkata } from './theme'
import type { Last } from './store'

const Splash = lazyPage(() => import('./Splash'))
const Home = lazyPage(() => import('./Home'))
const Garden = lazyPage(() => import('./Garden'))
const Subjects = lazyPage(() => import('./Subjects'))
const SubjectPage = lazyPage(() => import('./SubjectPage'))
const Progress = lazyPage(() => import('./Progress'))
const Search = lazyPage(() => import('./Search'))
const Surprise = lazyPage(() => import('./Surprise'))

import './index.css'
import Icon from './Icon'

const studying = (p: string) => p === 'subjects' || p === 'subject' || p === 'progress' || p === 'search'

type Page = 'splash' | 'home' | 'subjects' | 'subject' | 'garden' | 'progress' | 'search'

export default function App() {
  const [page, setPage] = useState<Page>('splash')
  const [wipe, setWipe] = useState<'in' | 'out' | null>(null)
  const [slug, setSlug] = useState('')
  const target = useRef<Page>('home')
  const targetSlug = useRef('')
  const targetResume = useRef<Last | undefined>(undefined)
  const prevMute = useRef(false)
  const [resume, setResume] = useState<Last | undefined>()
  const { night, greeting, time } = useKolkata()
  const special = useSpecial()
  const [zoom, setZoom] = useState(false)

  useEffect(() => {
    setNightAudio(night)
  }, [night])

  // badges pull in all the study content, so they load later and never delay the first screen
  useEffect(() => {
    const go = () => void import('./badges').then((m) => m.startBadges())
    const id = window.setTimeout(go, 4000)
    return () => clearTimeout(id)
  }, [])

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
    // Study mode starts silent. Her saved sound choice is untouched, and the sound comes back when she returns to the desk
    // unless she switched it herself while studying.
    if (!studying(page) && studying(to)) {
      prevMute.current = isMuted()
      setMuted(true, false)
    } else if (studying(page) && !studying(to) && isMuted() && localStorage.getItem('muted') !== '1') {
      setMuted(prevMute.current, false)
    }
    targetSlug.current = subject
    targetResume.current = from
    if (to === 'garden') {
      setZoom(true)
      sfx.sparkle()
    } else if (to === 'subjects' || to === 'subject' || to === 'progress' || to === 'search') sfx.chime()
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

  // warm up the heavy chunks while she is still on the splash screen
  useEffect(() => {
    const idle = (window as unknown as { requestIdleCallback?: (f: () => void) => number }).requestIdleCallback ?? ((f: () => void) => window.setTimeout(f, 1200))
    let t = 0
    idle(() => {
      // wait a few seconds so the first screen stays smooth, then fetch the heavy pages
      t = window.setTimeout(() => {
        void import('./Home')
        void import('./Subjects')
      }, 5000)
    })
    return () => clearTimeout(t)
  }, [])

  return (
    <>
      <GooDefs />
      <SoundToggle />
      <Suspense fallback={<div className="loading">Loading…</div>}>
        {page === 'splash' && <Splash onStart={() => go('home')} disabled={wipe !== null} night={night} />}
        {page === 'home' && <Home onOpen={() => go('subjects')} onGarden={() => go('garden')} night={night} greeting={special ? 'Happy Birthday Astha' : greeting.text} party={special} zoom={zoom} />}
        {page === 'garden' && <Garden onBack={() => go('home')} />}
        {page === 'subjects' && <Subjects onBack={() => go('home')} onProgress={() => go('progress')} onSearch={() => go('search')} onOpen={(sl, from) => go('subject', sl, from)} greeting={greeting} />}
        {page === 'search' && <Search onBack={() => go('subjects')} onOpen={(sl, from) => go('subject', sl, from)} />}
        {page === 'progress' && <Progress onBack={() => go('subjects')} onOpen={(sl, from) => go('subject', sl, from)} />}
        {page === 'subject' && <SubjectPage key={slug + (resume ? 'r' : '')} slug={slug} resume={resume} onBack={() => go('subjects')} />}
        {special && <Surprise active ready={page !== 'splash'} />}
      </Suspense>
      <Toasts />
      <aside className="mode-chip" aria-label="Current time"><Icon name="clock" size={15} /> {time} IST</aside>
      {wipe && <GooWipe phase={wipe} />}
    </>
  )
}
