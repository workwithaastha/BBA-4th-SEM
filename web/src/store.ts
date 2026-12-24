/** Tiny localStorage helpers: study progress and best quiz scores (silently ignored if storage is blocked). */
const get = <T,>(k: string, d: T): T => {
  try {
    const v = localStorage.getItem(k)
    return v ? (JSON.parse(v) as T) : d
  } catch {
    return d
  }
}
const set = (k: string, v: unknown) => {
  try {
    localStorage.setItem(k, JSON.stringify(v))
  } catch {
    /* ignore */
  }
}

/** Anything that listens for study activity (the badge checker) is told after each save. */
const listeners = new Set<() => void>()
export const onActivity = (f: () => void) => {
  listeners.add(f)
  return () => {
    listeners.delete(f)
  }
}
const ping = () => {
  setTimeout(() => listeners.forEach((f) => f()), 0)
}

export const getDone = (slug: string) => get<number[]>(`done:${slug}`, [])
export const toggleDone = (slug: string, unit: number) => {
  const d = getDone(slug)
  set(`done:${slug}`, d.includes(unit) ? d.filter((x) => x !== unit) : [...d, unit])
  ping()
}

export type Best = { score: number; total: number }
export const getBest = (slug: string, unit: number | 'all') => get<Best | null>(`best:${slug}:${unit}`, null)
export const saveBest = (slug: string, unit: number | 'all', score: number, total: number) => {
  const b = getBest(slug, unit)
  if (!b || score / total > b.score / b.total) set(`best:${slug}:${unit}`, { score, total })
}

/** Where she stopped: the last unit and tab opened (for "continue where you left off"). */
export type Last = { slug: string; no: number; tab: 'notes' | 'quiz' | 'qa'; anchor?: string }
export const getLast = () => get<Last | null>('last', null)
export const saveLast = (l: Last) => set('last', { slug: l.slug, no: l.no, tab: l.tab })

/** Bookmarked MCQ ids per subject. */
export const getBm = (slug: string) => get<number[]>(`bm:${slug}`, [])
export const toggleBm = (slug: string, id: number) => {
  const b = getBm(slug)
  const n = b.includes(id) ? b.filter((x) => x !== id) : [...b, id]
  set(`bm:${slug}`, n)
  return n
}

/** Today as YYYY-MM-DD in IST, so streaks follow her day, not the server's. */
export const dayKey = (d = new Date()) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(d)

/** Study activity per day (any unit opened, quiz finished, card graded...). Drives the streak. */
export const getDays = () => get<Record<string, number>>('days', {})
export const touchDay = () => {
  const d = getDays()
  const k = dayKey()
  d[k] = (d[k] ?? 0) + 1
  set('days', d)
  ping()
}

/** Minutes spent in focus mode per day. */
export const getFocusMins = () => get<Record<string, number>>('fmin', {})
export const addFocusMins = (m: number) => {
  if (m <= 0) return
  const f = getFocusMins()
  const k = dayKey()
  f[k] = (f[k] ?? 0) + m
  set('fmin', f)
  ping()
}

/** Finished Pomodoro rounds per day. */
export const getPomo = () => get<Record<string, number>>('pomo', {})
export const addPomo = () => {
  const p = getPomo()
  const k = dayKey()
  p[k] = (p[k] ?? 0) + 1
  set('pomo', p)
  ping()
}

/** Consecutive study days ending today (or yesterday, so the streak survives until she studies today). */
export const streakInfo = () => {
  const d = getDays()
  const keys = Object.keys(d).sort()
  const has = (t: number) => !!d[dayKey(new Date(t))]
  const DAY = 86400000
  let now = Date.now()
  if (!has(now)) now -= DAY
  let cur = 0
  for (let t = now; has(t); t -= DAY) cur++
  let best = 0
  let run = 0
  let prev = 0
  for (const k of keys) {
    const t = Date.parse(k + 'T00:00:00Z')
    run = prev && t - prev === DAY ? run + 1 : 1
    best = Math.max(best, run)
    prev = t
  }
  return { cur, best, total: keys.length }
}

/** Every finished quiz: when, which subject and unit (0 = mixed), score. Newest last, capped. */
export type Attempt = { t: number; slug: string; unit: number; score: number; total: number }
export const getHist = () => get<Attempt[]>('hist', [])

/** Right/wrong counts per MCQ id, to find weak questions and weak units. */
/** r / w: times right / wrong. ok: was the most recent answer right (so the question counts as learned). */
export type QStat = { r: number; w: number; ok?: boolean }
export const getStats = (slug: string) => get<Record<number, QStat>>(`stats:${slug}`, {})
export const logQuiz = (slug: string, unit: number, list: { id: number; answer: number }[], ans: (number | null)[]) => {
  const st = getStats(slug)
  let score = 0
  list.forEach((q, k) => {
    if (ans[k] === null) return
    const s = st[q.id] ?? { r: 0, w: 0 }
    if (ans[k] === q.answer) {
      s.r++
      s.ok = true
      score++
    } else {
      s.w++
      s.ok = false
    }
    st[q.id] = s
  })
  set(`stats:${slug}`, st)
  set('hist', [...getHist(), { t: Date.now(), slug, unit, score, total: list.length }].slice(-80))
  touchDay()
}

/** Bookmarked note sections and Q&A answers, keyed "n:<unit>:<id>" and "q:<unit>:<id>". */
export const getNb = (slug: string) => get<string[]>(`nb:${slug}`, [])
export const toggleNb = (slug: string, key: string) => {
  const b = getNb(slug)
  const n = b.includes(key) ? b.filter((x) => x !== key) : [...b, key]
  set(`nb:${slug}`, n)
  return n
}

/** Flashcard grades per card id: 1 = knows it, 0 = still learning. */
export const getFc = (slug: string) => get<Record<string, 0 | 1>>(`fc:${slug}`, {})
export const setFc = (slug: string, id: string, v: 0 | 1 | null) => {
  const f = getFc(slug)
  if (v === null) delete f[id]
  else f[id] = v
  set(`fc:${slug}`, f)
}

/** How much of a question set has been learned: its latest answer was right. */
export const learnedStats = (slug: string, ids: number[]) => {
  const st = getStats(slug)
  const ok = ids.filter((id) => st[id]?.ok === true).length
  const weak = ids.filter((id) => st[id]?.ok === false).length
  return { ok, weak, fresh: ids.length - ok - weak, total: ids.length, pct: ids.length ? Math.round((ok / ids.length) * 100) : 0 }
}
/** Questions whose latest answer was wrong. */
export const weakIds = (slug: string) => {
  const st = getStats(slug)
  return Object.keys(st).map(Number).filter((id) => st[id].ok === false)
}

/** Best score (percent) for each fixed practice set of a subject. */
export const getSetBest = (slug: string) => get<Record<string, number>>(`ps:${slug}`, {})
export const saveSetBest = (slug: string, key: string, pct: number) => {
  const all = getSetBest(slug)
  if (pct > (all[key] ?? -1)) set(`ps:${slug}`, { ...all, [key]: pct })
}

/** Spaced repetition (Leitner boxes). Each card sits in a box 0-5; a card she knows moves up and comes back after a longer
 *  gap (1, 3, 7, 14, 30 days), a card she misses drops to box 0 and is due again today. */
export type Sr = { box: number; due: number }
const DAYMS = 86400000
export const SR_GAPS = [0, 1, 3, 7, 14, 30]
export const dayNum = () => Math.floor(Date.parse(dayKey() + 'T00:00:00Z') / DAYMS)
export const getSr = (slug: string) => get<Record<string, Sr>>(`sr:${slug}`, {})
export const gradeSr = (slug: string, id: string, knew: boolean) => {
  const m = getSr(slug)
  const box = knew ? Math.min(5, (m[id]?.box ?? 0) + 1) : 0
  m[id] = { box, due: dayNum() + SR_GAPS[box] }
  set(`sr:${slug}`, m)
}
/** Days until a card would come back if graded now (0 = today). */
export const gapIfGraded = (slug: string, id: string, knew: boolean) => (knew ? SR_GAPS[Math.min(5, (getSr(slug)[id]?.box ?? 0) + 1)] : 0)
/** A card is due when its review date has come. Cards graded before this feature (no date yet) are due if she was still learning them. */
export const isDue = (sr: Record<string, Sr>, id: string, grade: 0 | 1 | undefined) => {
  const e = sr[id]
  return e ? e.due <= dayNum() : grade === 0
}
export const resetSr = (slug: string, ids: string[]) => {
  const m = getSr(slug)
  ids.forEach((id) => delete m[id])
  set(`sr:${slug}`, m)
}

/** Note sections she has marked as read, keyed "<unit>:<section id>". */
export const getRead = (slug: string) => get<string[]>(`rd:${slug}`, [])
export const setRead = (slug: string, keys: string[], on: boolean) => {
  const cur = new Set(getRead(slug))
  keys.forEach((k) => (on ? cur.add(k) : cur.delete(k)))
  set(`rd:${slug}`, [...cur])
  if (on) touchDay()
  return [...cur]
}
/** Put a card's review date back exactly as it was (used by Undo). */
export const restoreSr = (slug: string, id: string, e: Sr | undefined) => {
  const m = getSr(slug)
  if (e) m[id] = e
  else delete m[id]
  set(`sr:${slug}`, m)
}

/** "Did you understand this?" answers for note sections and whole units, keyed "<unit>:<section id>" or "<unit>:*" for a unit. */
export type Und = 'got' | 'unsure'
export const getUnd = (slug: string) => get<Record<string, Und>>(`und:${slug}`, {})
export const setUnd = (slug: string, key: string, v: Und | null) => {
  const m = getUnd(slug)
  if (v) m[key] = v
  else delete m[key]
  set(`und:${slug}`, m)
  if (v) touchDay()
  ping()
  return { ...m }
}

/** Revision reminders: the day number (see dayNum) when a section or unit should be revised again. They show inside the site. */
export type Rem = { due: number }
export const getRem = (slug: string) => get<Record<string, Rem>>(`rem:${slug}`, {})
export const setRem = (slug: string, key: string, days: number | null) => {
  const m = getRem(slug)
  if (days === null) delete m[key]
  else m[key] = { due: dayNum() + days }
  set(`rem:${slug}`, m)
  return { ...m }
}
export type DueItem = { slug: string; key: string; due: number }
/** Every reminder that has come due, across all subjects, oldest first. */
export function dueReminders(): DueItem[] {
  const out: DueItem[] = []
  const today = dayNum()
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i) ?? ''
      if (!k.startsWith('rem:')) continue
      const slug = k.slice(4)
      for (const [key, r] of Object.entries(getRem(slug))) if (r.due <= today) out.push({ slug, key, due: r.due })
    }
  } catch {
    /* ignore */
  }
  return out.sort((a, b) => a.due - b.due)
}
/** Sections she was not sure about, across all subjects. */
export function unsureItems(): { slug: string; key: string }[] {
  const out: { slug: string; key: string }[] = []
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i) ?? ''
      if (!k.startsWith('und:')) continue
      const slug = k.slice(4)
      for (const [key, v] of Object.entries(getUnd(slug))) if (v === 'unsure') out.push({ slug, key })
    }
  } catch {
    /* ignore */
  }
  return out
}
export const dueLabel = (due: number) => {
  const d = due - dayNum()
  if (d <= 0) return 'due today'
  if (d === 1) return 'tomorrow'
  return new Date(due * 86400000).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' })
}
