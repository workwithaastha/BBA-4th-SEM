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

export const getDone = (slug: string) => get<number[]>(`done:${slug}`, [])
export const toggleDone = (slug: string, unit: number) => {
  const d = getDone(slug)
  set(`done:${slug}`, d.includes(unit) ? d.filter((x) => x !== unit) : [...d, unit])
}

export type Best = { score: number; total: number }
export const getBest = (slug: string, unit: number | 'all') => get<Best | null>(`best:${slug}:${unit}`, null)
export const saveBest = (slug: string, unit: number | 'all', score: number, total: number) => {
  const b = getBest(slug, unit)
  if (!b || score / total > b.score / b.total) set(`best:${slug}:${unit}`, { score, total })
}

/** Where she stopped: the last unit and tab opened (for "continue where you left off"). */
export type Last = { slug: string; no: number; tab: 'notes' | 'quiz' | 'qa' }
export const getLast = () => get<Last | null>('last', null)
export const saveLast = (l: Last) => set('last', l)

/** Bookmarked MCQ ids per subject. */
export const getBm = (slug: string) => get<number[]>(`bm:${slug}`, [])
export const toggleBm = (slug: string, id: number) => {
  const b = getBm(slug)
  const n = b.includes(id) ? b.filter((x) => x !== id) : [...b, id]
  set(`bm:${slug}`, n)
  return n
}
