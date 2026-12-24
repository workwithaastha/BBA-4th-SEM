import { cardsFor, subjects } from './content'
import type { IconName } from './Icon'
import { sfx } from './audio'
import { getDone, getDays, getFc, getFocusMins, getHist, getPomo, getStats, onActivity, streakInfo } from './store'
import { toast } from './toast'

/** Badges she earns by studying. Everything is worked out from her saved activity, so a badge can never be lost or faked. */
export type Metrics = {
  streak: number
  days: number
  answered: number
  perfect: number
  units: number
  subjects: number
  focus: number
  pomos: number
  cards: number
}
export type Badge = { id: string; title: string; desc: string; icon: IconName; m: keyof Metrics; n: number }

export const BADGES: Badge[] = [
  { id: 'first', title: 'First step', desc: 'Study on 1 day', icon: 'spark', m: 'days', n: 1 },
  { id: 's3', title: '3-day streak', desc: 'Study 3 days in a row', icon: 'flame', m: 'streak', n: 3 },
  { id: 's7', title: 'Week warrior', desc: 'Study 7 days in a row', icon: 'flame', m: 'streak', n: 7 },
  { id: 's14', title: 'Fortnight focus', desc: 'Study 14 days in a row', icon: 'flame', m: 'streak', n: 14 },
  { id: 's30', title: 'Unstoppable', desc: 'Study 30 days in a row', icon: 'flame', m: 'streak', n: 30 },
  { id: 'q50', title: 'Quiz starter', desc: 'Answer 50 MCQs', icon: 'target', m: 'answered', n: 50 },
  { id: 'q200', title: 'Quiz master', desc: 'Answer 200 MCQs', icon: 'target', m: 'answered', n: 200 },
  { id: 'q500', title: 'MCQ machine', desc: 'Answer 500 MCQs', icon: 'target', m: 'answered', n: 500 },
  { id: 'perfect', title: 'Perfect score', desc: '100% in a quiz of 10 or more', icon: 'trophy', m: 'perfect', n: 1 },
  { id: 'u1', title: 'Unit done', desc: 'Complete your first unit', icon: 'check', m: 'units', n: 1 },
  { id: 'u5', title: 'Five units', desc: 'Complete 5 units', icon: 'check', m: 'units', n: 5 },
  { id: 'sub1', title: 'Subject star', desc: 'Complete a whole subject', icon: 'star', m: 'subjects', n: 1 },
  { id: 'suball', title: 'Semester ready', desc: 'Complete every subject', icon: 'trophy', m: 'subjects', n: subjects.length },
  { id: 'f60', title: 'Deep focus', desc: '60 minutes in focus mode', icon: 'focus', m: 'focus', n: 60 },
  { id: 'f300', title: 'Focus hero', desc: '300 minutes in focus mode', icon: 'focus', m: 'focus', n: 300 },
  { id: 'p1', title: 'First Pomodoro', desc: 'Finish a 25 minute round', icon: 'clock', m: 'pomos', n: 1 },
  { id: 'p10', title: 'Pomodoro pro', desc: 'Finish 10 Pomodoro rounds', icon: 'clock', m: 'pomos', n: 10 },
  { id: 'c50', title: 'Card collector', desc: 'Know 50 flashcards', icon: 'cards', m: 'cards', n: 50 },
  { id: 'c200', title: 'Memory champion', desc: 'Know 200 flashcards', icon: 'cards', m: 'cards', n: 200 },
]

const sum = (o: Record<string, number>) => Object.values(o).reduce((a, b) => a + b, 0)

export const metrics = (): Metrics => {
  const st = streakInfo()
  const answered = subjects.reduce((n, s) => n + Object.values(getStats(s.slug)).reduce((a, x) => a + x.r + x.w, 0), 0)
  const done = subjects.map((s) => getDone(s.slug).length)
  return {
    streak: Math.max(st.cur, st.best),
    days: Object.keys(getDays()).length,
    answered,
    perfect: getHist().some((h) => h.total >= 10 && h.score === h.total) ? 1 : 0,
    units: done.reduce((a, b) => a + b, 0),
    subjects: subjects.filter((s, i) => s.units.length > 0 && done[i] >= s.units.length).length,
    focus: sum(getFocusMins()),
    pomos: sum(getPomo()),
    cards: subjects.reduce((n, s) => {
      const g = getFc(s.slug)
      return n + cardsFor(s).filter((c) => g[c.id] === 1).length
    }, 0),
  }
}

const KEY = 'badges'
export const getEarned = (): Record<string, number> => {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? '{}') as Record<string, number>
  } catch {
    return {}
  }
}

/** Awards anything newly reached. One badge gets its own pop-up; several at once (e.g. the first time this ships) are rolled into one. */
export const checkBadges = () => {
  const have = getEarned()
  const m = metrics()
  const fresh = BADGES.filter((b) => !have[b.id] && m[b.m] >= b.n)
  if (!fresh.length) return
  const t = Date.now()
  fresh.forEach((b) => (have[b.id] = t))
  try {
    localStorage.setItem(KEY, JSON.stringify(have))
  } catch {
    /* ignore */
  }
  sfx.chime()
  if (fresh.length === 1) toast(`Badge unlocked: ${fresh[0].title}! ${fresh[0].desc}.`)
  else toast(`${fresh.length} new badges unlocked! See them in My progress.`)
}

let started = false
/** Checks once on load, then after every saved bit of study activity. */
export const startBadges = () => {
  if (started) return
  started = true
  onActivity(checkBadges)
  setTimeout(checkBadges, 1500)
}
