import { ContactShadows, Environment, Html, Lightformer, RoundedBox } from '@react-three/drei'
import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import { Pop } from './anim'
import { babble, sfx } from './audio'
import Critters from './Critters'
import { Balloons, burst, Confetti, Hearts, Rainbow, Sky, Stars } from './Extras'
import { glowTexture, weaveTextures, woodTextures } from './textures'
import Bunting from './Bunting'
import Party3D from './Party3D'
import Window from './Window'
import RoomXmas from './RoomXmas'
import { XMAS } from './GardenChristmas'
import { useLite } from './perf'

const bookColors = ['#ff7aa2', '#7aa2ff', '#ffd166', '#6ee7b7']

function Books() {
  return (
    <Pop position={[-1.5, 0.12, 0.2]} delay={0.6}>
      {bookColors.map((c, i) => (
        <RoundedBox
          key={c}
          args={[1.2 - i * 0.05, 0.2, 0.85]}
          radius={0.04}
          position={[i % 2 ? 0.05 : -0.05, i * 0.21, 0]}
          rotation={[0, (i - 1.5) * 0.12, 0]}
          castShadow
          receiveShadow
        >
          <meshPhysicalMaterial color={c} roughness={0.45} clearcoat={0.4} />
        </RoundedBox>
      ))}
    </Pop>
  )
}

const easeIO = (x: number) => (x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2)
const clamp01 = (x: number) => Math.min(Math.max(x, 0), 1)

/** Roundrect path helper for the canvas screen. */
function rr(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  c.beginPath()
  c.moveTo(x + r, y)
  c.arcTo(x + w, y, x + w, y + h, r)
  c.arcTo(x + w, y + h, x, y + h, r)
  c.arcTo(x, y + h, x, y, r)
  c.arcTo(x, y, x + w, y, r)
  c.closePath()
}

/** The laptop display: dreamy wallpaper, menu bar, a "Click here to start study" button that a cursor keeps clicking, and a dock. */
/* ---- tiny canvas drawings for the laptop screen (instead of emoji) ---- */
/** Crescent and four-point spark for the glowing mark on the laptop lid (built once). */
const LID_MOON = (() => {
  const R = 0.11
  const r = 0.093
  const dx = 0.055
  const sh = new THREE.Shape()
  // intersection of the outer circle (centre 0,0) and the bite circle (centre dx,0)
  const x = (dx * dx + R * R - r * r) / (2 * dx)
  const y = Math.sqrt(Math.max(0, R * R - x * x))
  const a1 = Math.atan2(y, x)
  const b1 = Math.atan2(y, x - dx)
  sh.absarc(0, 0, R, a1, Math.PI * 2 - a1, false)
  sh.absarc(dx, 0, r, Math.PI * 2 - b1, b1, true)
  return new THREE.ShapeGeometry(sh, 40)
})()
const LID_SPARK = (() => {
  const sh = new THREE.Shape()
  const cx = 0.115
  const cy = 0.085
  const R = 0.05
  sh.moveTo(cx, cy + R)
  sh.quadraticCurveTo(cx, cy, cx + R, cy)
  sh.quadraticCurveTo(cx, cy, cx, cy - R)
  sh.quadraticCurveTo(cx, cy, cx - R, cy)
  sh.quadraticCurveTo(cx, cy, cx, cy + R)
  return new THREE.ShapeGeometry(sh, 12)
})()

function drawMoon(c: CanvasRenderingContext2D, x: number, y: number, r: number) {
  c.save()
  c.fillStyle = '#fde68a'
  c.beginPath()
  c.arc(x, y, r, 0, Math.PI * 2)
  c.fill()
  c.globalCompositeOperation = 'destination-out'
  c.beginPath()
  c.arc(x + r * 0.55, y - r * 0.25, r * 0.85, 0, Math.PI * 2)
  c.fill()
  c.restore()
}
function drawSpark(c: CanvasRenderingContext2D, x: number, y: number, r: number) {
  c.beginPath()
  c.moveTo(x, y - r)
  c.quadraticCurveTo(x, y, x + r, y)
  c.quadraticCurveTo(x, y, x, y + r)
  c.quadraticCurveTo(x, y, x - r, y)
  c.quadraticCurveTo(x, y, x, y - r)
  c.fill()
}
function drawStatus(c: CanvasRenderingContext2D, right: number, y: number) {
  c.save()
  c.strokeStyle = '#ffffff'
  c.fillStyle = '#ffffff'
  c.lineWidth = 1.8
  c.lineCap = 'round'
  // battery
  c.strokeRect(right - 58, y - 6, 26, 12)
  c.fillRect(right - 55, y - 3, 20, 6)
  c.fillRect(right - 31, y - 2.5, 3, 5)
  // wifi
  for (let i = 1; i <= 3; i++) {
    c.beginPath()
    c.arc(right - 84, y + 6, i * 4.5, -Math.PI * 0.8, -Math.PI * 0.2)
    c.stroke()
  }
  c.restore()
}
function dockGlyph(c: CanvasRenderingContext2D, kind: number, x: number, y: number) {
  c.save()
  c.strokeStyle = '#ffffff'
  c.fillStyle = '#ffffff'
  c.lineWidth = 2.6
  c.lineCap = 'round'
  c.lineJoin = 'round'
  c.translate(x, y)
  if (kind === 0) {
    // open book
    c.beginPath()
    c.moveTo(0, -9)
    c.quadraticCurveTo(-9, -13, -15, -9)
    c.lineTo(-15, 10)
    c.quadraticCurveTo(-9, 6, 0, 11)
    c.quadraticCurveTo(9, 6, 15, 10)
    c.lineTo(15, -9)
    c.quadraticCurveTo(9, -13, 0, -9)
    c.moveTo(0, -9)
    c.lineTo(0, 11)
    c.stroke()
  } else if (kind === 1) {
    c.beginPath()
    c.arc(0, 0, 13, 0, Math.PI * 2)
    c.moveTo(-6, 0)
    c.lineTo(-2, 5)
    c.lineTo(7, -5)
    c.stroke()
  } else if (kind === 2) {
    c.beginPath()
    c.moveTo(-12, 12)
    c.lineTo(-10, 4)
    c.lineTo(7, -13)
    c.lineTo(13, -7)
    c.lineTo(-4, 10)
    c.closePath()
    c.stroke()
  } else if (kind === 3) {
    c.beginPath()
    c.roundRect(-11, -13, 22, 26, 4)
    c.moveTo(-5, -5)
    c.lineTo(5, -5)
    c.moveTo(-5, 1)
    c.lineTo(5, 1)
    c.moveTo(-5, 7)
    c.lineTo(1, 7)
    c.stroke()
  } else {
    drawMoon(c, -2, 0, 12)
    drawSpark(c, 10, -9, 5)
  }
  c.restore()
}

function Screen({ night, hot }: { night: boolean; hot: { current: boolean } }) {
  const { canvas, tex } = useMemo(() => {
    const canvas = document.createElement('canvas')
    canvas.width = 768
    canvas.height = 472
    const tex = new THREE.CanvasTexture(canvas)
    tex.colorSpace = THREE.SRGBColorSpace
    tex.anisotropy = 8
    return { canvas, tex }
  }, [])
  const glare = useMemo(() => {
    const c = document.createElement('canvas')
    c.width = 256
    c.height = 160
    const g = c.getContext('2d')!
    const gr = g.createLinearGradient(0, 0, 256, 160)
    gr.addColorStop(0, 'rgba(255,255,255,0)')
    gr.addColorStop(0.36, 'rgba(255,255,255,0.16)')
    gr.addColorStop(0.5, 'rgba(255,255,255,0.03)')
    gr.addColorStop(0.62, 'rgba(255,255,255,0.1)')
    gr.addColorStop(1, 'rgba(255,255,255,0)')
    g.fillStyle = gr
    g.fillRect(0, 0, 256, 160)
    return new THREE.CanvasTexture(c)
  }, [])
  useFrame(({ clock }) => {
    const c = canvas.getContext('2d')
    if (!c) return
    const t = clock.elapsedTime
    const W = 768
    const H = 472
    // wallpaper
    const bg = c.createLinearGradient(0, 0, W, H)
    if (night) {
      bg.addColorStop(0, '#2a1b6e')
      bg.addColorStop(0.55, '#6a3fb5')
      bg.addColorStop(1, '#ff7fb5')
    } else {
      bg.addColorStop(0, '#ffd1e8')
      bg.addColorStop(0.55, '#c9b8ff')
      bg.addColorStop(1, '#9fd8ff')
    }
    c.fillStyle = bg
    c.fillRect(0, 0, W, H)
    for (let i = 0; i < 3; i++) {
      const x = W * (0.2 + 0.3 * i) + Math.sin(t * 0.5 + i * 2) * 60
      const y = H * (0.3 + 0.25 * ((i + 1) % 3)) + Math.cos(t * 0.4 + i) * 40
      const rg = c.createRadialGradient(x, y, 0, x, y, 190)
      rg.addColorStop(0, ['rgba(255,150,200,0.55)', 'rgba(140,200,255,0.5)', 'rgba(255,230,140,0.4)'][i])
      rg.addColorStop(1, 'rgba(255,255,255,0)')
      c.fillStyle = rg
      c.fillRect(0, 0, W, H)
    }
    for (let i = 0; i < 16; i++) {
      const a = 0.3 + 0.7 * Math.abs(Math.sin(t * 1.6 + i * 1.3))
      c.fillStyle = `rgba(255,255,255,${a * 0.9})`
      c.beginPath()
      c.arc((i * 131 + 30) % W, (i * 71 + 50) % (H - 120) + 30, 1.2 + a * 2.2, 0, 6.3)
      c.fill()
    }

    // menu bar
    c.fillStyle = 'rgba(255,255,255,0.28)'
    c.fillRect(0, 0, W, 30)
    c.fillStyle = '#ffffff'
    c.font = 'bold 17px system-ui, sans-serif'
    c.textAlign = 'left'
    c.textBaseline = 'middle'
    drawMoon(c, 24, 15, 8)
    c.fillStyle = '#ffffff'
    c.fillText('Astha\u2019s Study Desk', 42, 16)
    c.textAlign = 'right'
    c.font = '16px system-ui, sans-serif'
    c.fillText('100%', W - 16, 16)
    drawStatus(c, W - 16, 15)

    // window card
    const cx = W / 2
    const cardW = 520
    const cardH = 250
    const cy = 150
    c.save()
    c.shadowColor = 'rgba(40,10,90,0.35)'
    c.shadowBlur = 36
    c.shadowOffsetY = 14
    rr(c, cx - cardW / 2, cy, cardW, cardH, 28)
    c.fillStyle = 'rgba(255,255,255,0.8)'
    c.fill()
    c.restore()
    // traffic lights
    ;['#ff6b6b', '#ffd43b', '#51cf66'].forEach((col, i) => {
      c.fillStyle = col
      c.beginPath()
      c.arc(cx - cardW / 2 + 28 + i * 22, cy + 26, 6.5, 0, 6.3)
      c.fill()
    })
    c.textAlign = 'center'
    c.fillStyle = '#6c5ce7'
    c.font = 'bold 20px system-ui, sans-serif'
    c.fillText('BBA \u00b7 4th Semester', cx, cy + 68)
    c.fillStyle = '#3a2e5c'
    c.font = 'bold 40px system-ui, sans-serif'
    c.fillText('Ready to study? \u2728', cx, cy + 112)

    // the button
    const cyc = t % 6
    const press = cyc > 2.3 && cyc < 2.5 ? 0.95 : 1
    const pulse = 1 + Math.sin(t * 3.2) * 0.025 + (hot.current ? 0.05 : 0)
    const bw = 400 * pulse * press
    const bh = 66 * pulse * press
    const by = cy + 150
    c.save()
    c.shadowColor = hot.current ? 'rgba(255,77,141,0.95)' : 'rgba(255,77,141,0.55)'
    c.shadowBlur = hot.current ? 36 : 22
    rr(c, cx - bw / 2, by, bw, bh, bh / 2)
    const bt = c.createLinearGradient(cx - bw / 2, 0, cx + bw / 2, 0)
    bt.addColorStop(0, '#ff4d8d')
    bt.addColorStop(1, '#7b5cff')
    c.fillStyle = bt
    c.fill()
    c.restore()
    c.fillStyle = '#fff'
    c.font = 'bold 29px system-ui, sans-serif'
    c.textBaseline = 'middle'
    c.fillText('\u25B6  Click here to start study', cx, by + bh / 2 + 1)
    c.textBaseline = 'alphabetic'
    c.fillStyle = '#6b5f8f'
    c.font = '17px system-ui, sans-serif'
    c.fillText('notes  \u00b7  MCQs  \u00b7  Q&A', cx, cy + cardH + 30)

    // dock
    const icons = [0, 1, 2, 3, 4]
    rr(c, cx - 190, H - 70, 380, 56, 20)
    c.fillStyle = 'rgba(255,255,255,0.34)'
    c.fill()
    icons.forEach((ic, i) => {
      const hop = Math.max(0, Math.sin(t * 3 - i * 0.7)) * 8
      dockGlyph(c, ic, cx - 144 + i * 72, H - 42 - hop)
    })

    // cursor that keeps clicking the button
    const bx = cx + 60
    const byy = by + bh / 2 + 8
    let px: number, py: number
    if (cyc < 2) {
      const k = easeIO(cyc / 2)
      px = 690 + (bx - 690) * k
      py = 430 + (byy - 430) * k
    } else if (cyc < 3.6) {
      px = bx
      py = byy
    } else {
      const k = easeIO(clamp01((cyc - 3.6) / 1.6))
      px = bx + (690 - bx) * k
      py = byy + (430 - byy) * k
    }
    if (cyc > 2.3 && cyc < 3) {
      const k = (cyc - 2.3) / 0.7
      c.strokeStyle = `rgba(255,255,255,${0.9 * (1 - k)})`
      c.lineWidth = 4
      c.beginPath()
      c.arc(px, py, 8 + k * 36, 0, 6.3)
      c.stroke()
    }
    c.save()
    c.translate(px, py)
    c.fillStyle = '#ffffff'
    c.strokeStyle = '#2b2d42'
    c.lineWidth = 2.5
    c.beginPath()
    c.moveTo(0, 0)
    c.lineTo(0, 30)
    c.lineTo(8, 23)
    c.lineTo(14, 36)
    c.lineTo(20, 33)
    c.lineTo(14, 21)
    c.lineTo(24, 21)
    c.closePath()
    c.fill()
    c.stroke()
    c.restore()
    tex.needsUpdate = true
  })
  return (
    <>
      <mesh position={[0, 0.56, 0.037]}>
        <planeGeometry args={[1.52, 0.935]} />
        <meshBasicMaterial map={tex} toneMapped={false} />
      </mesh>
      {/* glass reflection */}
      <mesh position={[0, 0.56, 0.039]}>
        <planeGeometry args={[1.52, 0.935]} />
        <meshBasicMaterial map={glare} transparent blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
      </mesh>
    </>
  )
}

const KEY_GEO = new THREE.BoxGeometry(0.088, 0.02, 0.078)

/** Backlit keyboard: five rows of keys on a glowing deck. */
function Keyboard({ night }: { night: boolean }) {
  const ref = useRef<THREE.InstancedMesh>(null)
  const keys = useMemo(() => {
    const list: [number, number, number][] = []
    for (let r = 0; r < 4; r++) {
      const n = r === 0 ? 14 : r === 3 ? 12 : 14
      for (let i = 0; i < n; i++) list.push([(i - (n - 1) / 2) * 0.1, -0.3 + r * 0.1, r === 0 ? 0.6 : 1])
    }
    ;[-0.65, -0.55, -0.45, 0.45, 0.55, 0.65].forEach((x) => list.push([x, 0.1, 1]))
    return list
  }, [])
  useEffect(() => {
    const m = ref.current
    if (!m) return
    const o = new THREE.Object3D()
    keys.forEach(([x, z, s], i) => {
      o.position.set(x, 0.095, z)
      o.scale.set(1, 1, s)
      o.updateMatrix()
      m.setMatrixAt(i, o.matrix)
    })
    m.instanceMatrix.needsUpdate = true
  }, [keys])
  return (
    <group position={[0, 0, -0.08]}>
      <mesh position={[0, 0.074, 0]}>
        <boxGeometry args={[1.5, 0.012, 0.55]} />
        <meshStandardMaterial color="#14161d" roughness={0.6} emissive="#ff9ecb" emissiveIntensity={night ? 0.5 : 0.12} />
      </mesh>
      <instancedMesh ref={ref} args={[KEY_GEO, undefined, keys.length]} castShadow>
        <meshStandardMaterial color="#2a2d3a" roughness={0.45} metalness={0.1} />
      </instancedMesh>
      <mesh position={[0, 0.095, 0.1]} castShadow>
        <boxGeometry args={[0.48, 0.02, 0.078]} />
        <meshStandardMaterial color="#2a2d3a" roughness={0.45} />
      </mesh>
    </group>
  )
}

function Laptop({ onOpen, night, greeting }: { onOpen: () => void; night: boolean; greeting: string }) {
  const lid = useRef<THREE.Group>(null)
  const led = useRef<THREE.MeshBasicMaterial>(null)
  const hot = useRef(false)
  const metal = { color: '#d9deea', metalness: 0.9, roughness: 0.26 }
  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    // lid swings open after the laptop pops in
    if (lid.current) lid.current.rotation.x = 1.5 + (-0.28 - 1.5) * easeIO(clamp01((t - 1.5) / 1.3))
    if (led.current) led.current.opacity = 0.5 + 0.5 * Math.abs(Math.sin(t * 2))
  })
  return (
    <Pop position={[0.2, 0.07, -0.5]} delay={0.8}>
      <group
        scale={1.35}
        onClick={(e) => {
          e.stopPropagation()
          document.body.style.cursor = ''
          onOpen()
        }}
        onPointerOver={() => { document.body.style.cursor = 'pointer'; hot.current = true }}
        onPointerOut={() => { document.body.style.cursor = ''; hot.current = false }}
      >
        {/* aluminium body, with a slightly narrower top plate and rounded edges */}
        <RoundedBox args={[1.7, 0.07, 1.1]} radius={0.032} position={[0, 0.035, 0]} castShadow receiveShadow>
          <meshStandardMaterial {...metal} />
        </RoundedBox>
        <RoundedBox args={[1.64, 0.02, 1.04]} radius={0.02} position={[0, 0.075, 0]} receiveShadow>
          <meshStandardMaterial {...metal} roughness={0.34} />
        </RoundedBox>
        <Keyboard night={night} />
        {/* trackpad */}
        <RoundedBox args={[0.55, 0.008, 0.32]} radius={0.025} position={[0, 0.088, 0.38]} receiveShadow>
          <meshPhysicalMaterial color="#c9d0df" metalness={0.5} roughness={0.15} clearcoat={0.8} />
        </RoundedBox>
        {/* front thumb notch + little power light */}
        <mesh position={[0, 0.07, 0.552]}>
          <boxGeometry args={[0.24, 0.02, 0.02]} />
          <meshStandardMaterial color="#aab2c4" metalness={0.7} roughness={0.4} />
        </mesh>
        <mesh position={[0.72, 0.09, 0.47]}>
          <circleGeometry args={[0.012, 12]} />
          <meshBasicMaterial ref={led} color="#7dffb0" transparent toneMapped={false} />
        </mesh>
        {/* hinge */}
        <mesh position={[0, 0.085, -0.55]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.03, 0.03, 1.5, 16]} />
          <meshStandardMaterial color="#3a3f4f" metalness={0.8} roughness={0.35} />
        </mesh>
        {/* lid: pivots on the hinge */}
        <group ref={lid} position={[0, 0.085, -0.55]} rotation={[1.5, 0, 0]}>
          <RoundedBox args={[1.7, 1.1, 0.045]} radius={0.028} position={[0, 0.55, 0]} castShadow>
            <meshStandardMaterial {...metal} />
          </RoundedBox>
          {/* glowing brand mark on the back of the lid: a crescent moon and a spark */}
          <mesh position={[0, 0.58, -0.024]} rotation={[0, Math.PI, 0]} geometry={LID_MOON}>
            <meshBasicMaterial color="#fde68a" toneMapped={false} side={THREE.DoubleSide} />
          </mesh>
          <mesh position={[0, 0.58, -0.024]} rotation={[0, Math.PI, 0]} geometry={LID_SPARK}>
            <meshBasicMaterial color="#fff6c8" toneMapped={false} side={THREE.DoubleSide} />
          </mesh>
          {/* black bezel + camera */}
          <RoundedBox args={[1.64, 1.04, 0.01]} radius={0.02} position={[0, 0.55, 0.026]}>
            <meshStandardMaterial color="#0b0c10" roughness={0.3} />
          </RoundedBox>
          <mesh position={[0, 1.065, 0.033]}>
            <circleGeometry args={[0.012, 12]} />
            <meshStandardMaterial color="#1b1e2b" roughness={0.2} metalness={0.5} />
          </mesh>
          <mesh position={[0.05, 1.065, 0.033]}>
            <circleGeometry args={[0.006, 8]} />
            <meshBasicMaterial color="#7dffb0" toneMapped={false} />
          </mesh>
          <Screen night={night} hot={hot} />
          <pointLight position={[0, 0.5, 0.6]} intensity={night ? 3.5 : 1.2} color="#ffb3d9" distance={night ? 4 : 2.5} />
        </group>
      </group>
      <Html position={[0, 2.0, -0.4]} center zIndexRange={[5, 0]} style={{ pointerEvents: 'none' }}>
        <div className="pet-tag hint" style={{ ['--d' as string]: '3s' }}>
          {greeting}! Click the laptop to study · tap the window · drag the cuties!
        </div>
      </Html>
    </Pop>
  )
}

const CHAI_LINES = ['Chai ek nasha hai... piiilooo!', 'Ek cup chai, phir padhai!', 'Chai pi lo, thoda relax kar lo', 'Chai is a nasha... pilo pilo piiilooo']

/** The chai cup: tap it and it sings that chai is a nasha. */
function Mug() {
  const puffs = useRef<(THREE.Mesh | null)[]>([])
  const cup = useRef<THREE.Group>(null)
  const clock = useThree((s) => s.clock)
  const tapAt = useRef(-99)
  const [line, setLine] = useState<string | null>(null)
  const n = useRef(0)
  const timer = useRef(0)
  useEffect(() => () => window.clearTimeout(timer.current), [])
  const tap = (e: { stopPropagation: () => void }) => {
    e.stopPropagation()
    tapAt.current = clock.elapsedTime
    const text = CHAI_LINES[n.current++ % CHAI_LINES.length]
    setLine(text)
    sfx.slurp()
    window.setTimeout(() => babble('Chai', text), 350)
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setLine(null), 4800)
  }
  useFrame(({ clock }) => {
    const k = clock.elapsedTime - tapAt.current
    if (cup.current) {
      cup.current.rotation.z = k < 1.2 ? Math.sin(k * 16) * 0.18 * (1 - k / 1.2) : 0
      cup.current.position.y = k < 0.6 ? Math.sin((k / 0.6) * Math.PI) * 0.12 : 0
    }
    puffs.current.forEach((m, i) => {
      if (!m) return
      const p = (clock.elapsedTime * (k < 2 ? 0.9 : 0.35) + i / 3) % 1
      m.position.set(Math.sin(p * 7 + i * 2) * 0.06, 0.5 + p * 0.6, 0)
      m.scale.setScalar(0.04 + p * 0.1)
      ;(m.material as THREE.MeshBasicMaterial).opacity = 0.5 * (1 - p)
    })
  })
  return (
    <Pop position={[1.9, 0.07, 0.6]} delay={1.0}>
      <group
        ref={cup}
        onClick={tap}
        onPointerOver={() => { document.body.style.cursor = 'pointer' }}
        onPointerOut={() => { document.body.style.cursor = '' }}
      >
      <mesh position={[0, 0.2, 0]} castShadow>
        <cylinderGeometry args={[0.2, 0.18, 0.4, 32]} />
        <meshPhysicalMaterial color="#ffffff" roughness={0.2} clearcoat={1} />
      </mesh>
      <mesh position={[0, 0.38, 0]}>
        <cylinderGeometry args={[0.17, 0.17, 0.02, 32]} />
        <meshStandardMaterial color="#b9803f" roughness={0.3} />
      </mesh>
      <mesh position={[0.23, 0.2, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <torusGeometry args={[0.1, 0.03, 10, 20]} />
        <meshPhysicalMaterial color="#ffffff" roughness={0.2} clearcoat={1} />
      </mesh>
      {[0, 1, 2].map((i) => (
        <mesh key={i} ref={(el) => { puffs.current[i] = el }}>
          <sphereGeometry args={[1, 12, 12]} />
          <meshBasicMaterial color="#ffffff" transparent opacity={0.5} />
        </mesh>
      ))}
      </group>
      {line && (
        <Html position={[0, 1.15, 0]} center zIndexRange={[20, 10]} style={{ pointerEvents: 'none' }}>
          <div className="pet-say" key={line}>{line}</div>
        </Html>
      )}
    </Pop>
  )
}

const CACTUS_LINES = [
  'Ouch! Careful, I am prickly!',
  'I only need water once a week. Do not forget me!',
  'Fun fact: I can live without water for ages. Can you skip chai that long?',
  'Hug me? Maybe not. Wave from far away instead.',
  'I am not grumpy. I am just spiky on the outside.',
  'Sunshine is my favourite subject. What is yours?',
  'Study a little, rest a little. I will keep watch.',
  'You are doing great. I am rooting for you. Get it? Rooting!',
  'Even a cactus blooms when the time is right. So will you.',
  'Pssst, drink some water. I will not tell anyone.',
]

/** The little cactus on the desk: tap it and it wobbles, goes "ouch" and chats. */
function Plant() {
  const leaves = useRef<THREE.Group>(null)
  const pot = useRef<THREE.Group>(null)
  const clock = useThree((s) => s.clock)
  const tapAt = useRef(-99)
  const [line, setLine] = useState<string | null>(null)
  const n = useRef(Math.floor(Math.random() * CACTUS_LINES.length))
  const timer = useRef(0)
  useEffect(() => () => window.clearTimeout(timer.current), [])
  const tap = (e: { stopPropagation: () => void }) => {
    e.stopPropagation()
    tapAt.current = clock.elapsedTime
    const text = CACTUS_LINES[n.current++ % CACTUS_LINES.length]
    setLine(text)
    sfx.boing()
    window.setTimeout(() => babble('Cactus', text), 250)
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setLine(null), 5200)
  }
  useFrame(({ clock: c }) => {
    const k = c.elapsedTime - tapAt.current
    if (leaves.current) leaves.current.rotation.z = Math.sin(c.elapsedTime * 1.2) * 0.05
    if (pot.current) {
      const w = k < 1 ? Math.sin(k * 22) * 0.12 * (1 - k) : 0
      pot.current.rotation.z = w
      pot.current.scale.set(1 + Math.abs(w) * 0.4, 1 - Math.abs(w) * 0.5, 1 + Math.abs(w) * 0.4)
    }
  })
  return (
    <Pop position={[2.1, 0.07, -0.7]} delay={1.1}>
      <group
        ref={pot}
        onClick={tap}
        onPointerOver={() => { document.body.style.cursor = 'pointer' }}
        onPointerOut={() => { document.body.style.cursor = '' }}
      >
        <mesh position={[0, 0.2, 0]} castShadow>
          <cylinderGeometry args={[0.25, 0.18, 0.4, 20]} />
          <meshStandardMaterial color="#ff9f6b" roughness={0.7} />
        </mesh>
        <group ref={leaves} position={[0, 0.4, 0]}>
          {[0, 1, 2, 3, 4].map((i) => (
            <mesh key={i} position={[Math.sin(i * 1.3) * 0.15, 0.2 + (i % 2) * 0.1, Math.cos(i * 1.3) * 0.15]} castShadow>
              <sphereGeometry args={[0.18, 16, 16]} />
              <meshStandardMaterial color="#4cc38a" roughness={0.6} />
            </mesh>
          ))}
          <mesh position={[0.1, 0.52, 0.05]}>
            <sphereGeometry args={[0.06, 12, 12]} />
            <meshStandardMaterial color="#ff5c8a" emissive="#ff5c8a" emissiveIntensity={0.3} />
          </mesh>
        </group>
      </group>
      {line && (
        <Html position={[0, 1.35, 0]} center zIndexRange={[20, 10]} style={{ pointerEvents: 'none' }}>
          <div className="pet-say" key={line}>{line}</div>
        </Html>
      )}
    </Pop>
  )
}

/** Desk lamp that really glows: bright bulb, soft halo, and a warm pool of light on the desk. It breathes a little. */
function Lamp({ night }: { night: boolean }) {
  const halo = useRef<THREE.Sprite>(null)
  const light = useRef<THREE.PointLight>(null)
  const pool = useRef<THREE.MeshBasicMaterial>(null)
  const glow = useMemo(() => glowTexture(), [])
  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    const k = 1 + Math.sin(t * 1.3) * 0.04 + Math.sin(t * 7.1) * Math.sin(t * 2.3) * 0.02
    if (halo.current) halo.current.scale.setScalar((night ? 2.6 : 1.3) * k)
    if (light.current) light.current.intensity = (night ? 16 : 2.5) * k
    if (pool.current) pool.current.opacity = (night ? 0.75 : 0.2) * k
  })
  return (
    <Pop position={[-2.3, 0.07, -0.8]} delay={1.2}>
      <mesh castShadow>
        <cylinderGeometry args={[0.3, 0.3, 0.06, 24]} />
        <meshPhysicalMaterial color="#2d3436" roughness={0.35} metalness={0.6} clearcoat={0.6} />
      </mesh>
      <mesh position={[0, 0.7, 0]} castShadow>
        <cylinderGeometry args={[0.03, 0.03, 1.4, 8]} />
        <meshPhysicalMaterial color="#2d3436" roughness={0.35} metalness={0.6} clearcoat={0.6} />
      </mesh>
      <mesh position={[0.15, 1.4, 0]} rotation={[0, 0, -0.5]}>
        <coneGeometry args={[0.3, 0.4, 28, 1, true]} />
        <meshStandardMaterial color="#ffd166" side={2} emissive="#ffb703" emissiveIntensity={night ? 1.1 : 0.6} roughness={0.6} />
      </mesh>
      {/* the bulb */}
      <mesh position={[0.2, 1.3, 0]}>
        <sphereGeometry args={[0.08, 16, 16]} />
        <meshBasicMaterial color="#fff6d8" toneMapped={false} />
      </mesh>
      <sprite ref={halo} position={[0.2, 1.3, 0.02]}>
        <spriteMaterial map={glow} color="#ffd9a0" transparent depthWrite={false} blending={THREE.AdditiveBlending} opacity={night ? 0.95 : 0.5} toneMapped={false} />
      </sprite>
      <pointLight ref={light} position={[0.25, 1.25, 0.15]} intensity={night ? 16 : 2.5} color="#ffd9a0" distance={night ? 9 : 5} decay={1.6} />
      {/* pool of warm light on the desk */}
      <mesh position={[0.5, 0.025, 0.1]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[1.5, 40]} />
        <meshBasicMaterial ref={pool} map={glow} color="#ffcf8a" transparent opacity={0.7} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
      </mesh>
    </Pop>
  )
}

function DeskTop() {
  const wood = useMemo(() => woodTextures(), [])
  const weave = useMemo(() => weaveTextures(), [])
  return (
    <Pop delay={0.1}>
      <RoundedBox args={[11, 0.16, 4.6]} radius={0.07} receiveShadow castShadow>
        <meshPhysicalMaterial color="#ffffff" map={wood.map} bumpMap={wood.bump} bumpScale={1.2} roughness={0.5} clearcoat={0.3} clearcoatRoughness={0.35} />
      </RoundedBox>
      {[[-5, -2], [5, -2], [-5, 2], [5, 2]].map(([x, z]) => (
        <mesh key={`${x}${z}`} position={[x, -0.75, z]} castShadow>
          <cylinderGeometry args={[0.1, 0.07, 1.4, 12]} />
          <meshStandardMaterial color="#c99a73" roughness={0.6} />
        </mesh>
      ))}
      <mesh position={[0.2, 0.075, 1.0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <circleGeometry args={[1.9, 64]} />
        <meshStandardMaterial color="#ffc2dc" map={weave.map} bumpMap={weave.bump} bumpScale={1.5} roughness={1} />
      </mesh>
    </Pop>
  )
}

export default function Desk({ onOpen, onGarden, night, greeting, party = false }: { onOpen: () => void; onGarden: () => void; night: boolean; greeting: string; party?: boolean }) {
  const lite = useLite()
  useEffect(() => {
    if (!party) return
    const id = setInterval(() => burst([(Math.random() - 0.5) * 6, 1.4 + Math.random() * 1.4, (Math.random() - 0.5) * 2.5]), 2600)
    return () => clearInterval(id)
  }, [party])
  return (
    <>
      <Environment key={night ? 'n' : 'd'} resolution={256} frames={1}>
        <Lightformer form="rect" intensity={night ? 0.8 : 2.5} position={[0, 5, 3]} scale={[10, 3, 1]} color={night ? '#8f9cff' : '#fff0f5'} />
        <Lightformer form="rect" intensity={1.6} position={[-5, 2, -2]} scale={[4, 6, 1]} color="#cdb8ff" rotation-y={Math.PI / 2} />
        <Lightformer form="ring" intensity={1.2} position={[4, 3, -3]} scale={3} color="#ffd9a0" />
      </Environment>
      <hemisphereLight args={[night ? '#8ea0ff' : '#ffffff', night ? '#2a1f55' : '#ffd9ec', night ? 0.35 : 0.5]} />
      <directionalLight position={[5, 3, -4]} intensity={night ? 0.5 : 0.6} color={night ? '#c0b0ff' : '#ffe9f5'} />
      <ambientLight intensity={night ? 0.18 : 0.35} color={night ? '#7480d8' : '#ffffff'} />
      <directionalLight
        position={night ? [-4, 6, 3] : [4, 6, 3]}
        color={night ? '#a9b8ff' : '#ffffff'}
        intensity={night ? 0.8 : 1.8}
        castShadow={!lite}
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-7}
        shadow-camera-right={7}
        shadow-camera-top={6}
        shadow-camera-bottom={-6}
        shadow-camera-near={0.5}
        shadow-camera-far={20}
        shadow-bias={-0.0005}
        shadow-radius={4}
      />
      <Sky night={night} />
      {!lite && <Stars />}
      <Window night={night} onOpen={onGarden} />
      {XMAS && <RoomXmas />}
      {party && <Bunting />}
      {party && <Party3D night={night} />}
      {!night && (
        <Pop position={[1.4, -1.2, -7.6]} delay={0.4}>
          <Rainbow />
        </Pop>
      )}
      <group>
        <group>
          <DeskTop />
          <Books />
          <Laptop onOpen={onOpen} night={night} greeting={greeting} />
          <Mug />
          <Plant />
          <Lamp night={night} />
          <Critters party={party} />
          <Hearts />
          <Confetti />
          <Balloons />
        </group>
      </group>
      <ContactShadows position={[0, -1.4, 0]} opacity={0.35} scale={16} blur={2.5} />
    </>
  )
}
