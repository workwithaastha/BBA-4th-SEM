import { CanvasTexture, RepeatWrapping, SRGBColorSpace } from 'three'

/** Procedural textures (drawn on <canvas>, no image files) that add realism: fur, wood, fabric, soft shadow. */

function canvas(w: number, h = w) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  return { c, g: c.getContext('2d')! }
}

function tex(c: HTMLCanvasElement, repeatX = 1, repeatY = 1, color = false) {
  const t = new CanvasTexture(c)
  t.wrapS = t.wrapT = RepeatWrapping
  t.repeat.set(repeatX, repeatY)
  t.anisotropy = 4
  if (color) t.colorSpace = SRGBColorSpace
  return t
}

/** Tiny seeded random so the textures look the same every visit. */
function rng(seed: number) {
  let s = seed
  return () => {
    s = (s * 16807) % 2147483647
    return (s - 1) / 2147483646
  }
}

let fuzzCache: { a1: CanvasTexture; a2: CanvasTexture; bump: CanvasTexture } | null = null
/** Fur strands: two cut-out "hair" layers (alpha) plus a soft bump map for the plush base. */
export function fuzzTextures() {
  if (fuzzCache) return fuzzCache
  const dots = (seed: number, count: number, rMin: number, rMax: number) => {
    const { c, g } = canvas(128)
    g.fillStyle = '#000'
    g.fillRect(0, 0, 128, 128)
    const r = rng(seed)
    g.fillStyle = '#fff'
    for (let i = 0; i < count; i++) {
      const x = r() * 128
      const y = r() * 128
      const rad = rMin + r() * (rMax - rMin)
      for (const dx of [-128, 0, 128]) for (const dy of [-128, 0, 128]) {
        g.beginPath()
        g.ellipse(x + dx, y + dy, rad, rad * (1 + r() * 0.8), r() * Math.PI, 0, Math.PI * 2)
        g.fill()
      }
    }
    return tex(c, 4, 2)
  }
  const { c, g } = canvas(128)
  const r = rng(7)
  g.fillStyle = '#808080'
  g.fillRect(0, 0, 128, 128)
  for (let i = 0; i < 900; i++) {
    const v = Math.floor(90 + r() * 90)
    const rad = 1 + r() * 2.2
    const x = r() * 128
    const y = r() * 128
    const grad = g.createRadialGradient(x, y, 0, x, y, rad)
    grad.addColorStop(0, `rgb(${v},${v},${v})`)
    grad.addColorStop(1, 'rgba(128,128,128,0)')
    g.fillStyle = grad
    g.fillRect(x - rad, y - rad, rad * 2, rad * 2)
  }
  fuzzCache = { a1: dots(11, 300, 1.8, 3), a2: dots(23, 180, 1.4, 2.4), bump: tex(c, 4, 2) }
  return fuzzCache
}

let woodCache: { map: CanvasTexture; bump: CanvasTexture } | null = null
/** Warm wood grain with a few knots. */
export function woodTextures() {
  if (woodCache) return woodCache
  const W = 1024
  const H = 512
  const col = canvas(W, H)
  const bmp = canvas(W, H)
  const r = rng(3)
  col.g.fillStyle = '#e8b894'
  col.g.fillRect(0, 0, W, H)
  bmp.g.fillStyle = '#808080'
  bmp.g.fillRect(0, 0, W, H)
  // long grain lines that bend slightly
  for (let i = 0; i < 260; i++) {
    const y0 = r() * H
    const amp = 2 + r() * 10
    const freq = 0.002 + r() * 0.004
    const ph = r() * 6.28
    const dark = r() < 0.6
    const a = 0.04 + r() * 0.12
    for (const [g, base] of [[col.g, dark ? '90,52,24' : '255,226,190'], [bmp.g, dark ? '40,40,40' : '200,200,200']] as const) {
      g.strokeStyle = `rgba(${base},${a})`
      g.lineWidth = 0.6 + r() * 2
      g.beginPath()
      for (let x = 0; x <= W; x += 16) {
        const y = y0 + Math.sin(x * freq + ph) * amp
        if (x === 0) g.moveTo(x, y)
        else g.lineTo(x, y)
      }
      g.stroke()
    }
  }
  // knots
  for (let k = 0; k < 4; k++) {
    const x = r() * W
    const y = r() * H
    for (let ring = 5; ring > 0; ring--) {
      col.g.strokeStyle = `rgba(110,66,34,${0.12 + ring * 0.03})`
      col.g.lineWidth = 1.5
      col.g.beginPath()
      col.g.ellipse(x, y, ring * 9, ring * 4.5, 0, 0, Math.PI * 2)
      col.g.stroke()
    }
  }
  woodCache = { map: tex(col.c, 1, 1, true), bump: tex(bmp.c, 1, 1) }
  return woodCache
}

let weaveCache: { map: CanvasTexture; bump: CanvasTexture } | null = null
/** Woven cloth for the rug. */
export function weaveTextures() {
  if (weaveCache) return weaveCache
  const S = 64
  const col = canvas(S)
  const bmp = canvas(S)
  const r = rng(5)
  col.g.fillStyle = '#ffffff'
  col.g.fillRect(0, 0, S, S)
  bmp.g.fillStyle = '#808080'
  bmp.g.fillRect(0, 0, S, S)
  const step = 4
  for (let y = 0; y < S; y += step) {
    for (let x = 0; x < S; x += step) {
      const over = ((x + y) / step) % 2 === 0
      const v = over ? 255 : 150
      bmp.g.fillStyle = `rgb(${v},${v},${v})`
      bmp.g.fillRect(x, y, step - 0.6, step - 0.6)
      const sh = 235 + Math.floor(r() * 20) - (over ? 0 : 24)
      col.g.fillStyle = `rgb(${sh},${sh},${sh})`
      col.g.fillRect(x, y, step - 0.6, step - 0.6)
    }
  }
  weaveCache = { map: tex(col.c, 14, 14, true), bump: tex(bmp.c, 14, 14) }
  return weaveCache
}

let blobCache: CanvasTexture | null = null
/** Soft round shadow that sits under each pet. */
export function blobTexture() {
  if (blobCache) return blobCache
  const { c, g } = canvas(128)
  const grad = g.createRadialGradient(64, 64, 4, 64, 64, 62)
  grad.addColorStop(0, 'rgba(20,10,40,0.75)')
  grad.addColorStop(0.5, 'rgba(20,10,40,0.35)')
  grad.addColorStop(1, 'rgba(20,10,40,0)')
  g.fillStyle = grad
  g.fillRect(0, 0, 128, 128)
  blobCache = tex(c)
  blobCache.wrapS = blobCache.wrapT = 1001 // ClampToEdge
  return blobCache
}

let glowCache: CanvasTexture | null = null
/** Round soft glow (warm white centre fading to nothing), used for lamp halos and light pools. */
export function glowTexture() {
  if (glowCache) return glowCache
  const { c, g } = canvas(128)
  const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64)
  grad.addColorStop(0, 'rgba(255,244,214,1)')
  grad.addColorStop(0.25, 'rgba(255,214,140,0.55)')
  grad.addColorStop(0.6, 'rgba(255,190,110,0.15)')
  grad.addColorStop(1, 'rgba(255,180,100,0)')
  g.fillStyle = grad
  g.fillRect(0, 0, 128, 128)
  glowCache = tex(c, 1, 1, true)
  glowCache.wrapS = glowCache.wrapT = 1001
  return glowCache
}

let streakCache: CanvasTexture | null = null
/** Long soft streak for wind lines. */
export function streakTexture() {
  if (streakCache) return streakCache
  const { c, g } = canvas(256, 16)
  const grad = g.createLinearGradient(0, 0, 256, 0)
  grad.addColorStop(0, 'rgba(255,255,255,0)')
  grad.addColorStop(0.5, 'rgba(255,255,255,0.9)')
  grad.addColorStop(1, 'rgba(255,255,255,0)')
  g.fillStyle = grad
  g.beginPath()
  g.ellipse(128, 8, 128, 4, 0, 0, Math.PI * 2)
  g.fill()
  streakCache = tex(c)
  streakCache.wrapS = streakCache.wrapT = 1001
  return streakCache
}

/** Painted view outside the window: sky gradient, stars, glow on the horizon and rolling hills. */
export function skyTexture(night: boolean) {
  const W = night ? 2048 : 1024
  const H = night ? 683 : 342
  const { c, g } = canvas(W, H)
  const r = rng(night ? 42 : 17)
  const sky = g.createLinearGradient(0, 0, 0, H * 0.78)
  if (night) {
    sky.addColorStop(0, '#04062a')
    sky.addColorStop(0.25, '#0c1668')
    sky.addColorStop(0.5, '#2c2a9c')
    sky.addColorStop(0.75, '#7b3fc4')
    sky.addColorStop(1, '#ff8fc6')
  } else {
    sky.addColorStop(0, '#8fd3ff')
    sky.addColorStop(0.6, '#c7e8ff')
    sky.addColorStop(1, '#ffe3f1')
  }
  g.fillStyle = sky
  g.fillRect(0, 0, W, H)
  if (night) {
    const blob = (x: number, y: number, rad: number, col: string) => {
      const gr = g.createRadialGradient(x, y, 0, x, y, rad)
      gr.addColorStop(0, col)
      gr.addColorStop(1, 'rgba(0,0,0,0)')
      g.fillStyle = gr
      g.fillRect(x - rad, y - rad, rad * 2, rad * 2)
    }
    // soft nebula clouds in purple, blue and pink
    for (let i = 0; i < 14; i++) {
      const col = ['rgba(176,92,255,0.22)', 'rgba(70,140,255,0.2)', 'rgba(255,120,200,0.14)'][i % 3]
      blob(r() * W, r() * H * 0.6, 160 + r() * 260, col)
    }
    // the Milky Way: a diagonal band of glow and dense tiny stars
    const mw = (u: number) => ({ x: W * (0.05 + u * 0.9), y: H * (0.5 - u * 0.4) })
    for (let i = 0; i < 26; i++) {
      const p = mw(i / 25)
      blob(p.x, p.y, 120 + r() * 70, 'rgba(190,175,255,0.10)')
    }
    for (let i = 0; i < 700; i++) {
      const p = mw(r())
      const x = p.x + (r() + r() + r() - 1.5) * 90
      const y = p.y + (r() + r() + r() - 1.5) * 70
      g.fillStyle = `rgba(240,235,255,${0.2 + r() * 0.5})`
      g.fillRect(x, y, 1.2, 1.2)
    }
    // stars: many small ones with a tint, some bigger with a glow, a few with sparkle crosses
    const tints = ['255,255,255', '200,220,255', '255,240,200', '255,200,230']
    for (let i = 0; i < 900; i++) {
      const y = r() * H * 0.66
      const a = 0.25 + r() * 0.75
      g.fillStyle = `rgba(${tints[i % 4]},${a})`
      g.beginPath()
      g.arc(r() * W, y, 0.5 + r() * 1.3, 0, Math.PI * 2)
      g.fill()
    }
    for (let i = 0; i < 48; i++) {
      const x = r() * W
      const y = r() * H * 0.6
      blob(x, y, 8 + r() * 8, `rgba(${tints[i % 4]},0.85)`)
      g.fillStyle = 'rgba(255,255,255,0.95)'
      g.beginPath()
      g.arc(x, y, 1.4 + r() * 0.8, 0, Math.PI * 2)
      g.fill()
      if (i % 4 === 0) {
        g.strokeStyle = 'rgba(255,255,255,0.7)'
        g.lineWidth = 1
        const l = 9 + r() * 9
        g.beginPath()
        g.moveTo(x - l, y)
        g.lineTo(x + l, y)
        g.moveTo(x, y - l)
        g.lineTo(x, y + l)
        g.stroke()
      }
    }
  }
  const hills = (base: number, amp: number, f: number, col: string, ph: number) => {
    g.fillStyle = col
    g.beginPath()
    g.moveTo(0, H)
    for (let x = 0; x <= W; x += 8) g.lineTo(x, H * base + Math.sin(x * f + ph) * amp + Math.sin(x * f * 2.3 + ph * 2) * amp * 0.4)
    g.lineTo(W, H)
    g.closePath()
    g.fill()
  }
  hills(0.72, 14, 0.006, night ? '#3a2f82' : '#b5e2c0', 1)
  hills(0.8, 16, 0.009, night ? '#241d5c' : '#8fd1a5', 3)
  // little pine trees on the near hill
  g.fillStyle = night ? '#150f3d' : '#5fb98a'
  for (let i = 0; i < 38; i++) {
    const x = r() * W
    const y = H * 0.84 + r() * H * 0.1
    const h = 14 + r() * 18
    g.beginPath()
    g.moveTo(x, y - h)
    g.lineTo(x - h * 0.28, y)
    g.lineTo(x + h * 0.28, y)
    g.fill()
  }
  hills(0.92, 10, 0.012, night ? '#0e0a2e' : '#6cc496', 5)
  const t = tex(c, 1, 1, true)
  t.wrapS = t.wrapT = 1001
  return t
}
