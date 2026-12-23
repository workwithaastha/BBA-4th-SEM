import { useEffect, useState } from 'react'

/** A hidden surprise for one day of the year. Switches on shortly before midnight IST the evening before. */
const TZ = 'Asia/Kolkata'
const [MONTH, DAY] = atob('MS04').split('-').map(Number)
const KEY = atob('aGI=')

function parts(d: Date) {
  const f = new Intl.DateTimeFormat('en-GB', { timeZone: TZ, month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', hour12: false })
  const o: Record<string, number> = {}
  for (const p of f.formatToParts(d)) if (p.type !== 'literal') o[p.type] = Number(p.value)
  return { m: o.month, d: o.day, h: o.hour % 24, min: o.minute }
}

export function isSpecial(now = new Date()): boolean {
  if (typeof location !== 'undefined' && new URLSearchParams(location.search).has(KEY)) return true
  const { m, d, h, min } = parts(now)
  if (m === MONTH && d === DAY) return true
  const eve = new Date(Date.UTC(2001, MONTH - 1, DAY - 1)) // the evening before
  return m === eve.getUTCMonth() + 1 && d === eve.getUTCDate() && h === 23 && min >= 59
}

/** Re-checks every few seconds, so the surprise can appear even while the page is already open. */
export function useSpecial() {
  const [on, setOn] = useState(() => isSpecial())
  useEffect(() => {
    const id = setInterval(() => setOn(isSpecial()), 5000)
    return () => clearInterval(id)
  }, [])
  return on
}

/** What each friend says on the special day. */
export const SPECIAL_LINES: Record<string, string[]> = {
  Mochi: ['Happy birthday Astha! 🎂🐰', 'I hopped all the way here to wish you! 🥕', 'Birthday hugs and carrot cake for you! 💕'],
  Honey: ['Happy birthday, my love! Big birthday hug! 🧸💗', 'Honey made you a wish: only happy days! 🎁', 'You are the sweetest, and today is all yours 💖'],
  Pebble: ['Happy birthday! Pebble slid here to party! 🐧🎉', 'Waddle waddle, it is your day! 💙', 'Make a wish, then blow the candles! 🕯️'],
  Rexy: ['ROAR! That means happy birthday! 🦖🎂', 'Rexy brought you a giant cake! 💚', 'Tiny arms, huge birthday wishes! 🎁'],
  Biscuit: ['Meow~ happy birthday, human! 😽🎂', 'Biscuit gives you extra purrs today 💕', 'Cake? Cuddles? Both, meow!'],
  Bao: ['Happy birthday! Bao brought you bamboo cake 🐼🎂', 'Birthday nap after cake? Yes please 😴', 'You are my favourite person, happy birthday 💕'],
  Petal: ['Happy birthday! Flutter flutter! 🦋🎉', 'My wings are dancing for you 💕'],
  Misty: ['Happy birthday, Astha! 🌸', 'May this year be soft and sparkly 💙'],
  Sunny: ['Happy birthday sunshine! ☀️🎂', 'Today you shine brighter than me! 💛'],
}

/** Little message bus between the party buttons (DOM) and the 3D scene. */
export const partyBus = new EventTarget()
export const party = {
  balloon: () => partyBus.dispatchEvent(new Event('balloon')),
  cheer: () => partyBus.dispatchEvent(new Event('cheer')),
}
