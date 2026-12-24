import { lazy, useSyncExternalStore } from 'react'
import type { ComponentType } from 'react'

/** Lite mode: no real-time shadows, fewer sparkles, cheaper fur. Auto-on for weak devices or when frames drop. */
const KEY = 'lite'
const guess = () => {
  try {
    const s = localStorage.getItem(KEY)
    if (s) return s === '1'
  } catch {
    /* ignore */
  }
  const n = navigator as Navigator & { deviceMemory?: number }
  const ipadOs = /Macintosh/i.test(navigator.userAgent) && navigator.maxTouchPoints > 1 // iPads say they are Macs
  return ipadOs || /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent) || (n.hardwareConcurrency ?? 8) <= 4 || (n.deviceMemory ?? 8) <= 4
}
let lite = guess()
const subs = new Set<() => void>()
export const isLite = () => lite
export function setLite(v: boolean) {
  if (v === lite) return
  lite = v
  try {
    localStorage.setItem(KEY, v ? '1' : '0')
  } catch {
    /* ignore */
  }
  subs.forEach((f) => f())
}
export const useLite = () =>
  useSyncExternalStore(
    (cb) => {
      subs.add(cb)
      return () => subs.delete(cb)
    },
    () => lite,
  )

/** lazy() that reloads the page once if a chunk is missing (the site was updated while the tab was open). */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function lazyPage<T extends ComponentType<any>>(load: () => Promise<{ default: T }>) {
  return lazy(() =>
    load().catch((e) => {
      if (!sessionStorage.getItem('chunk-retry')) {
        sessionStorage.setItem('chunk-retry', '1')
        window.location.reload()
        return new Promise<never>(() => {})
      }
      throw e
    }),
  )
}
