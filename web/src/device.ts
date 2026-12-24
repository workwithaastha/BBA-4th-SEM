// Reads the screen size, shape and input type, and writes them on <html> so the CSS (and any code) can adapt:
//   data-device = phone | tablet | laptop | desktop | tv      (by the shorter side and the width)
//   data-orient = portrait | landscape
//   data-input  = touch | mouse
//   data-short  = 1 when the window is very short (phone held sideways)
// It also sets --app-h to the real window height, because 100vh is too tall behind a phone's address bar.

export type Device = 'phone' | 'tablet' | 'laptop' | 'desktop' | 'tv'

export function deviceFor(w: number, h: number): Device {
  const short = Math.min(w, h)
  if (short < 600 && w < 1000) return 'phone'
  if (w < 1100 || short < 700) return 'tablet'
  if (w < 1500) return 'laptop'
  if (w < 2300) return 'desktop'
  return 'tv'
}

const isTouch = () => window.matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 1

function apply() {
  const w = window.innerWidth
  const h = window.innerHeight
  const root = document.documentElement
  root.dataset.device = deviceFor(w, h)
  root.dataset.orient = w >= h ? 'landscape' : 'portrait'
  root.dataset.input = isTouch() ? 'touch' : 'mouse'
  root.dataset.short = h < 520 ? '1' : '0'
  root.style.setProperty('--app-h', `${h}px`)
}

export function startDevice() {
  apply()
  let t = 0
  const soon = () => {
    window.clearTimeout(t)
    t = window.setTimeout(apply, 80)
  }
  window.addEventListener('resize', soon)
  window.addEventListener('orientationchange', soon)
}
