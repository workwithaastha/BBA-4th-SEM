import { useEffect, useState } from 'react'

export type Theme = 'day' | 'night'
const TZ = 'Asia/Kolkata'

export function kolkataHour(d: Date): number {
  const h = new Intl.DateTimeFormat('en-GB', { timeZone: TZ, hour: '2-digit', hour12: false }).format(d)
  return Number(h) % 24
}

export const kolkataTime = (d: Date) =>
  new Intl.DateTimeFormat('en-IN', { timeZone: TZ, hour: 'numeric', minute: '2-digit', hour12: true }).format(d).toUpperCase()

/** Morning (day) mode 06:00-17:59 IST, night mode 18:00-05:59 IST. */
export const themeForHour = (h: number): Theme => (h >= 6 && h < 18 ? 'day' : 'night')

export function greetingForHour(h: number): { text: string; emoji: string } {
  if (h >= 5 && h < 12) return { text: 'Good morning', emoji: '☀️' }
  if (h >= 12 && h < 17) return { text: 'Good afternoon', emoji: '🌤️' }
  if (h >= 17 && h < 21) return { text: 'Good evening', emoji: '🌆' }
  return { text: 'Hey night owl', emoji: '🌙' }
}

/** Astha prefers the moonlit dark theme, so night is the default; the chip lets her switch (saved). */
const saved = (): Theme => (localStorage.getItem('theme') === 'day' ? 'day' : 'night')

/** Live Kolkata clock (for the greeting); also sets <html data-theme="day|night"> for CSS. */
export function useKolkata() {
  const [now, setNow] = useState(() => new Date())
  const [theme, setTheme] = useState<Theme>(saved)
  const toggle = () =>
    setTheme((t) => {
      const n: Theme = t === 'night' ? 'day' : 'night'
      localStorage.setItem('theme', n)
      return n
    })
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 30000)
    return () => clearInterval(id)
  }, [])
  const hour = kolkataHour(now)
  useEffect(() => {
    document.documentElement.dataset.theme = theme
  }, [theme])
  return { theme, night: theme === 'night', greeting: greetingForHour(hour), time: kolkataTime(now), toggle }
}
