import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { sfx } from './audio'
import { useLite } from './perf'

/** Christmas in the moonlit garden: light snowfall, snow on the ground and on branches, pine forest, decorated trees with
 *  twinkling lights, gifts you can tap, a snowman and bokeh lights in the background. It shows from 1 December to 5 January
 *  (add ?xmas to the address to see it any time). */
const now = new Date()
export const XMAS = (now.getMonth() === 11) || (now.getMonth() === 0 && now.getDate() <= 5) || (typeof location !== 'undefined' && /[?&]xmas\b/.test(location.search))

function rng(seed: number) {
  let a = seed
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function dotTex() {
  const c = document.createElement('canvas')
  c.width = c.height = 64
  const g = c.getContext('2d')!
  const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32)
  grad.addColorStop(0, 'rgba(255,255,255,1)')
  grad.addColorStop(0.35, 'rgba(255,255,255,0.75)')
  grad.addColorStop(1, 'rgba(255,255,255,0)')
  g.fillStyle = grad
  g.fillRect(0, 0, 64, 64)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  return t
}

/** Patchy snow: soft white blobs on a transparent canvas, so grass and flowers still show through. */
function snowTex() {
  const c = document.createElement('canvas')
  c.width = c.height = 512
  const g = c.getContext('2d')!
  const r = rng(3)
  for (let i = 0; i < 420; i++) {
    const x = r() * 512
    const y = r() * 512
    const rad = 14 + r() * 46
    const grad = g.createRadialGradient(x, y, 0, x, y, rad)
    grad.addColorStop(0, 'rgba(236,244,255,0.55)')
    grad.addColorStop(1, 'rgba(236,244,255,0)')
    g.fillStyle = grad
    g.fillRect(x - rad, y - rad, rad * 2, rad * 2)
  }
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.repeat.set(3, 3)
  return t
}

/* ---------- shared twinkling bulb colours ---------- */
const BULBS = ['#ff3b3b', '#ffd23f', '#3ddc84', '#4aa3ff', '#ff7ad9', '#ffffff']
let bulbMats: THREE.MeshBasicMaterial[] | null = null
export const getBulbMats = () => (bulbMats ??= BULBS.map((c) => new THREE.MeshBasicMaterial({ color: c, toneMapped: false, vertexColors: true })))

/** A real bulb hanging from its string: pear-shaped glass (takes the material colour) with a dark metal cap on top.
 *  The glass has a bright rim-less core, so it reads as glowing glass rather than a plain ball. */
function makeBulb() {
  const R = 0.05
  const cy = -0.058
  const pts: THREE.Vector2[] = [new THREE.Vector2(0, cy - R)]
  for (let i = 1; i <= 12; i++) {
    const phi = Math.PI - (i / 12) * (Math.PI - 0.55)
    pts.push(new THREE.Vector2(R * Math.sin(phi), cy + R * Math.cos(phi)))
  }
  pts.push(new THREE.Vector2(0.02, -0.008), new THREE.Vector2(0.017, 0))
  const paint = (g: THREE.BufferGeometry, v: number) => {
    const n = g.attributes.position.count
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3).fill(v), 3))
    return g
  }
  const glass = paint(new THREE.LatheGeometry(pts, 14), 1)
  const cap = paint(new THREE.CylinderGeometry(0.02, 0.02, 0.03, 10).translate(0, 0.015, 0), 0.14)
  const ring = paint(new THREE.CylinderGeometry(0.0215, 0.0215, 0.006, 10).translate(0, 0.004, 0), 0.08)
  return mergeGeometries([glass, cap, ring])!
}
export const bulbGeo = makeBulb()

/** One shared animation: each colour pulses at its own pace, so strings of lights seem to chase each other. */
export function Twinkle() {
  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    getBulbMats().forEach((m, i) => {
      // each colour fades right down and flares back up at its own pace, so a string visibly chases and blinks
      const w = 0.5 + 0.5 * Math.sin(t * (2.2 + i * 0.55) + i * 1.7)
      m.color.set(BULBS[i]).multiplyScalar(0.1 + 1.5 * w * w)
    })
  })
  return null
}

/* ---------- snowfall ---------- */
function Snowfall() {
  const lite = useLite()
  const tex = useMemo(dotTex, [])
  const n = lite ? 220 : 480
  const pts = useRef<THREE.Points>(null)
  const data = useMemo(() => {
    const r = rng(19)
    const pos = new Float32Array(n * 3)
    const vel = new Float32Array(n * 3)
    for (let i = 0; i < n; i++) {
      pos[i * 3] = (r() - 0.5) * 30
      pos[i * 3 + 1] = r() * 10
      pos[i * 3 + 2] = -16 + r() * 28
      vel[i * 3] = 0.15 + r() * 0.35 // drift phase speed
      vel[i * 3 + 1] = 0.35 + r() * 0.45 // fall speed
      vel[i * 3 + 2] = r() * 6 // phase
    }
    return { pos, vel }
  }, [n])
  useFrame(({ clock }, dt) => {
    if (!pts.current) return
    const d = Math.min(dt, 0.05)
    const t = clock.elapsedTime
    const { pos, vel } = data
    for (let i = 0; i < n; i++) {
      pos[i * 3 + 1] -= vel[i * 3 + 1] * d
      pos[i * 3] += Math.sin(t * vel[i * 3] + vel[i * 3 + 2]) * 0.18 * d
      if (pos[i * 3 + 1] < 0) pos[i * 3 + 1] = 10
    }
    pts.current.geometry.attributes.position.needsUpdate = true
  })
  return (
    <points ref={pts} frustumCulled={false}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[data.pos, 3]} />
      </bufferGeometry>
      <pointsMaterial map={tex} size={0.14} sizeAttenuation transparent opacity={0.85} depthWrite={false} color="#f4f8ff" />
    </points>
  )
}

/* ---------- snow on the ground and fence ---------- */
function SnowCover() {
  const tex = useMemo(snowTex, [])
  return (
    <group>
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.012, -2]}>
        <circleGeometry args={[26, 48]} />
        <meshStandardMaterial map={tex} transparent color="#e7f0ff" roughness={1} depthWrite={false} />
      </mesh>
      {/* snow resting on the fence */}
      <mesh position={[0, 1.13, -6.2]}>
        <boxGeometry args={[18.4, 0.06, 0.13]} />
        <meshStandardMaterial color="#f2f7ff" roughness={1} />
      </mesh>
      {/* a few soft drifts */}
      {[
        [-5.5, 0.5, 3.4, 1.6],
        [6.8, -0.5, 4.4, 1.4],
        [-7.2, -1.0, -0.2, 1.8],
        [1.8, 0.2, -3.9, 2.0],
      ].map(([x, , z, s], i) => (
        <mesh key={i} position={[x, 0, z]} scale={[s, 0.22, s * 0.7]}>
          <sphereGeometry args={[0.8, 20, 12]} />
          <meshStandardMaterial color="#eaf2ff" roughness={1} />
        </mesh>
      ))}
    </group>
  )
}

/** White caps on the existing garden tree. */
function TreeCaps() {
  return (
    <group position={[-4.6, 0, -3.2]}>
      {[
        [0, 6.35, 0, 1.45],
        [0.3, 7.25, 0.2, 1.0],
        [1.0, 6.65, 0.9, 0.85],
        [-1.5, 5.75, 0.4, 0.95],
        [1.5, 5.85, -0.2, 1.0],
      ].map(([x, y, z, r], i) => (
        <mesh key={i} position={[x, y, z]} scale={[1, 0.28, 1]}>
          <sphereGeometry args={[r, 16, 10]} />
          <meshStandardMaterial color="#f2f7ff" roughness={1} />
        </mesh>
      ))}
    </group>
  )
}

/* ---------- conifers ---------- */
type LayerSpec = { y: number; r: number; h: number }
const layers = (n: number): LayerSpec[] => Array.from({ length: n }, (_, i) => ({ y: 0.5 + i * 0.62, r: 1.05 - i * 0.2, h: 1.15 }))

function Cones({ s, lay, green }: { s: number; lay: LayerSpec[]; green: string }) {
  return (
    <>
      {lay.map((l, i) => (
        <group key={i} position={[0, l.y * s, 0]}>
          <mesh position={[0, (l.h * s) / 2, 0]} castShadow>
            <coneGeometry args={[l.r * s, l.h * s, 10]} />
            <meshStandardMaterial color={green} roughness={1} />
          </mesh>
          {/* snow cap with the same slope as the cone */}
          <mesh position={[0, l.h * s * 0.8, 0]}>
            <coneGeometry args={[l.r * s * 0.4 * 1.06, l.h * s * 0.4, 10]} />
            <meshStandardMaterial color="#f4f8ff" roughness={1} />
          </mesh>
        </group>
      ))}
    </>
  )
}

function Pine({ x, z, s }: { x: number; z: number; s: number }) {
  return (
    <group position={[x, 0, z]}>
      <mesh position={[0, 0.35 * s, 0]}>
        <cylinderGeometry args={[0.1 * s, 0.16 * s, 0.8 * s, 6]} />
        <meshStandardMaterial color="#3b2a20" roughness={1} />
      </mesh>
      <Cones s={s} lay={layers(4)} green={s > 1.5 ? '#15402b' : '#1b4d33'} />
    </group>
  )
}

function Forest() {
  const lite = useLite()
  const trees = useMemo(() => {
    const r = rng(101)
    const out: { x: number; z: number; s: number }[] = []
    const n = lite ? 16 : 30
    for (let i = 0; i < n; i++) {
      const row = i % 3
      out.push({ x: -22 + (i / n) * 44 + (r() - 0.5) * 2, z: -9 - row * 3.2 - r() * 1.5, s: 1.5 + r() * 1.5 })
    }
    // a few at the sides, outside the hedges
    for (const [x, z] of [[-12.5, -2.5], [-14, -5], [12.5, -3], [14, -5.5]]) out.push({ x, z, s: 1.3 + r() * 0.8 })
    return out
  }, [lite])
  return (
    <group>
      {trees.map((t, i) => (
        <Pine key={i} {...t} />
      ))}
    </group>
  )
}

/* ---------- decorated Christmas trees ---------- */
export function XmasTree({ x, z, s = 1, big = false, y = 0, glow = false }: { x: number; z: number; s?: number; big?: boolean; y?: number; glow?: boolean }) {
  const bs = Math.max(s, 0.6) // keep bulbs visible on small trees
  const mats = getBulbMats()
  const star = useRef<THREE.Mesh>(null)
  const dot = useMemo(dotTex, [])
  const lay = useMemo(() => layers(4), [])
  const decor = useMemo(() => {
    const r = rng(Math.round(x * 31 + z * 17 + 5))
    const out: { p: [number, number, number]; c: number; ball: boolean }[] = []
    lay.forEach((l, i) => {
      const count = (big ? 15 : 9) - i * 2
      for (let k = 0; k < count; k++) {
        const a = (k / count) * Math.PI * 2 + r() * 0.5
        const u = 0.25 + r() * 0.5 // height along the cone, 0 = base
        const rad = l.r * (1 - u) * 0.96
        out.push({ p: [Math.cos(a) * rad * s, (l.y + u * l.h) * s, Math.sin(a) * rad * s], c: Math.floor(r() * BULBS.length), ball: r() > 0.62 })
      }
    })
    return out
  }, [lay, s, x, z, big])
  useFrame(({ clock }) => {
    if (star.current) star.current.rotation.y = clock.elapsedTime * 0.8
  })
  const top = (lay[lay.length - 1].y + lay[lay.length - 1].h) * s
  return (
    <group position={[x, y, z]}>
      <mesh position={[0, 0.25 * s, 0]}>
        <cylinderGeometry args={[0.12 * s, 0.18 * s, 0.6 * s, 8]} />
        <meshStandardMaterial color="#4a3426" roughness={1} />
      </mesh>
      <Cones s={s} lay={lay} green="#1d6a3d" />
      {decor.map((d, i) =>
        d.ball ? (
          <mesh key={i} position={d.p} scale={bs * 1.7}>
            <sphereGeometry args={[0.05, 10, 8]} />
            <meshStandardMaterial color={BULBS[d.c]} metalness={0.7} roughness={0.2} emissive={BULBS[d.c]} emissiveIntensity={0.25} />
          </mesh>
        ) : (
          <mesh key={i} position={d.p} geometry={bulbGeo} material={mats[d.c]} scale={bs} />
        ),
      )}
      {/* garland of tiny lights spiralling round the tree */}
      {Array.from({ length: big ? 40 : 22 }, (_, k) => {
        const u = k / (big ? 40 : 22)
        const a = u * Math.PI * 7
        const rad = (1.0 * (1 - u) + 0.05) * s * 0.92
        return <mesh key={k} position={[Math.cos(a) * rad, (0.7 + u * 2.2) * s, Math.sin(a) * rad]} geometry={bulbGeo} material={mats[(k + 3) % mats.length]} scale={bs * 0.8} />
      })}
      <mesh ref={star} position={[0, top + 0.12 * s, 0]} scale={s}>
        <octahedronGeometry args={[0.16, 0]} />
        <meshStandardMaterial color="#ffe27a" emissive="#ffc43a" emissiveIntensity={2.4} />
      </mesh>
      <sprite position={[0, top + 0.12 * s, 0]} scale={[1.2 * s, 1.2 * s, 1]}>
        <spriteMaterial map={dot} color="#ffd36b" transparent opacity={0.75} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
      </sprite>
      {big && <pointLight position={[0, 2.2 * s, 1.2]} color="#ffb870" intensity={7} distance={7} decay={2} />}
      {glow && <pointLight position={[0, 1.6 * s, 0.5]} color="#ffb870" intensity={2.2} distance={3.5} decay={2} />}
    </group>
  )
}

/* ---------- gifts ---------- */
/** Gifts: tapping one makes it jump. R3F gives us the clock inside useFrame, so tap time is stamped there. */
function Gifts() {
  const list = useMemo(
    () => [
      { x: 4.4, z: -0.2, w: 0.5, h: 0.4, d: 0.5, c: '#d62839', rib: '#ffd23f', ry: 0.3 },
      { x: 4.95, z: 0.05, w: 0.36, h: 0.3, d: 0.36, c: '#2a9d8f', rib: '#f4f1ea', ry: -0.2 },
      { x: 5.6, z: 0.0, w: 0.6, h: 0.5, d: 0.5, c: '#7b2cbf', rib: '#ffd23f', ry: 0.1 },
      { x: 6.3, z: -0.3, w: 0.38, h: 0.34, d: 0.38, c: '#f4a261', rib: '#264653', ry: 0.5 },
      { x: 5.0, z: -0.7, w: 0.3, h: 0.26, d: 0.3, c: '#4aa3ff', rib: '#ffffff', ry: 0.9 },
      { x: -6.1, z: 2.0, w: 0.5, h: 0.42, d: 0.5, c: '#2a9d8f', rib: '#ff7ad9', ry: 0.2 },
      { x: -5.5, z: 2.3, w: 0.34, h: 0.3, d: 0.34, c: '#d62839', rib: '#f4f1ea', ry: -0.4 },
      { x: -5.8, z: 2.8, w: 0.28, h: 0.24, d: 0.28, c: '#ffd23f', rib: '#d62839', ry: 0.6 },
      { x: 1.6, z: -2.0, w: 0.4, h: 0.34, d: 0.4, c: '#7b2cbf', rib: '#f4f1ea', ry: 0.1 },
      { x: -1.0, z: 3.7, w: 0.32, h: 0.28, d: 0.32, c: '#d62839', rib: '#ffd23f', ry: -0.3 },
    ],
    [],
  )
  return (
    <group>
      {list.map((g, i) => (
        <GiftTap key={i} s={1.7} {...g} />
      ))}
    </group>
  )
}

export function GiftTap(props: { x: number; z: number; w: number; h: number; d: number; c: string; rib: string; ry: number; s?: number }) {
  const g = useRef<THREE.Group>(null)
  const tap = useRef(-9)
  const clockRef = useRef<THREE.Clock | null>(null)
  useFrame(({ clock }) => {
    clockRef.current = clock
    if (!g.current) return
    const k = clock.elapsedTime - tap.current
    const on = k >= 0 && k < 0.7
    g.current.position.y = on ? Math.abs(Math.sin(k * 7)) * 0.28 * (1 - k / 0.7) : 0
    g.current.rotation.y = on ? Math.sin(k * 14) * 0.15 * (1 - k / 0.7) : 0
  })
  const { x, z, w, h, d, c, rib, ry, s = 1 } = props
  return (
    <group position={[x, 0, z]} rotation-y={ry} scale={s}>
      <group
        ref={g}
        onClick={(e) => {
          e.stopPropagation()
          if (clockRef.current) tap.current = clockRef.current.elapsedTime
          sfx.sparkle()
        }}
        onPointerOver={() => { document.body.style.cursor = 'pointer' }}
        onPointerOut={() => { document.body.style.cursor = '' }}
      >
        <mesh position={[0, h / 2, 0]} castShadow>
          <boxGeometry args={[w, h, d]} />
          <meshStandardMaterial color={c} roughness={0.55} />
        </mesh>
        <mesh position={[0, h / 2, 0]}>
          <boxGeometry args={[w + 0.012, h + 0.012, d * 0.18]} />
          <meshStandardMaterial color={rib} roughness={0.4} />
        </mesh>
        <mesh position={[0, h / 2, 0]}>
          <boxGeometry args={[w * 0.18, h + 0.014, d + 0.012]} />
          <meshStandardMaterial color={rib} roughness={0.4} />
        </mesh>
        {[-1, 1].map((sx) => (
          <mesh key={sx} position={[sx * 0.07, h + 0.04, 0]} rotation-z={sx * 0.6} scale={[1.5, 0.8, 0.8]}>
            <sphereGeometry args={[0.06, 10, 8]} />
            <meshStandardMaterial color={rib} roughness={0.4} />
          </mesh>
        ))}
        <mesh position={[0, h + 0.035, 0]}>
          <sphereGeometry args={[0.035, 8, 6]} />
          <meshStandardMaterial color={rib} roughness={0.4} />
        </mesh>
      </group>
    </group>
  )
}

/* ---------- snowman ---------- */
export function Snowman({ x, z, ry = -0.5, s = 1.7 }: { x: number; z: number; ry?: number; s?: number }) {
  const body = useRef<THREE.Group>(null)
  useFrame(({ clock }) => {
    if (body.current) body.current.rotation.z = Math.sin(clock.elapsedTime * 0.9) * 0.015
  })
  const snow = <meshStandardMaterial color="#f6f9ff" roughness={0.95} />
  return (
    <group position={[x, 0, z]} rotation-y={ry} scale={s}>
      <group ref={body}>
        <mesh position={[0, 0.32, 0]} castShadow>
          <sphereGeometry args={[0.4, 20, 14]} />
          {snow}
        </mesh>
        <mesh position={[0, 0.85, 0]} castShadow>
          <sphereGeometry args={[0.3, 20, 14]} />
          {snow}
        </mesh>
        <mesh position={[0, 1.28, 0]} castShadow>
          <sphereGeometry args={[0.21, 18, 12]} />
          {snow}
        </mesh>
        {[-0.07, 0.07].map((ex) => (
          <mesh key={ex} position={[ex, 1.33, 0.18]}>
            <sphereGeometry args={[0.025, 8, 6]} />
            <meshStandardMaterial color="#111" />
          </mesh>
        ))}
        <mesh position={[0, 1.27, 0.24]} rotation-x={Math.PI / 2}>
          <coneGeometry args={[0.035, 0.22, 8]} />
          <meshStandardMaterial color="#ff8a1f" roughness={0.6} />
        </mesh>
        {[0.72, 0.88, 1.02].map((y, i) => (
          <mesh key={y} position={[0, y, 0.28 - i * 0.03]}>
            <sphereGeometry args={[0.03, 8, 6]} />
            <meshStandardMaterial color="#222" />
          </mesh>
        ))}
        <mesh position={[0, 1.08, 0]} rotation-x={Math.PI / 2}>
          <torusGeometry args={[0.2, 0.05, 8, 20]} />
          <meshStandardMaterial color="#d62839" roughness={0.8} />
        </mesh>
        <mesh position={[0.1, 0.98, 0.17]}>
          <boxGeometry args={[0.08, 0.22, 0.05]} />
          <meshStandardMaterial color="#d62839" roughness={0.8} />
        </mesh>
        <mesh position={[0, 1.46, 0]}>
          <cylinderGeometry args={[0.2, 0.2, 0.025, 16]} />
          <meshStandardMaterial color="#1c1c22" roughness={0.6} />
        </mesh>
        <mesh position={[0, 1.58, 0]}>
          <cylinderGeometry args={[0.13, 0.13, 0.24, 16]} />
          <meshStandardMaterial color="#1c1c22" roughness={0.6} />
        </mesh>
        <mesh position={[0, 1.5, 0]}>
          <cylinderGeometry args={[0.135, 0.135, 0.04, 16]} />
          <meshStandardMaterial color="#d62839" roughness={0.6} />
        </mesh>
        {/* stick arms */}
        {[-1, 1].map((sx) => (
          <mesh key={sx} position={[sx * 0.42, 0.95, 0]} rotation-z={sx * -1.05}>
            <cylinderGeometry args={[0.014, 0.02, 0.55, 5]} />
            <meshStandardMaterial color="#4a3426" roughness={1} />
          </mesh>
        ))}
      </group>
    </group>
  )
}

/* ---------- decorative lights: garlands across the back and soft bokeh far away ---------- */
function Garlands() {
  const mats = getBulbMats()
  const strings = useMemo(() => {
    const out: { p: [number, number, number]; c: number }[] = []
    const defs = [
      { z: -8.4, y: 3.6, x0: -14, x1: 14, sag: 0.9, n: 56 },
      { z: -10.8, y: 4.6, x0: -18, x1: 18, sag: 1.2, n: 64 },
    ]
    defs.forEach((d, di) => {
      for (let i = 0; i <= d.n; i++) {
        const u = i / d.n
        // gentle scallops: several swags along the string
        const swags = 5
        const su = (u * swags) % 1
        out.push({ p: [d.x0 + u * (d.x1 - d.x0), d.y - Math.sin(su * Math.PI) * d.sag, d.z], c: (i + di) % mats.length })
      }
    })
    return out
  }, [mats.length])
  return (
    <group>
      {strings.map((b, i) => (
        <mesh key={i} position={b.p} geometry={bulbGeo} material={mats[b.c]} scale={1.6} />
      ))}
    </group>
  )
}

function Bokeh() {
  const lite = useLite()
  const tex = useMemo(dotTex, [])
  const items = useMemo(() => {
    const r = rng(77)
    const cols = ['#ffd27a', '#ff6b6b', '#6bd6ff', '#9dff9d', '#ffa6e6', '#ffffff']
    return Array.from({ length: lite ? 36 : 70 }, () => ({ x: (r() - 0.5) * 56, y: 0.8 + r() * 11, z: -16 - r() * 14, s: 0.7 + r() * 1.9, c: cols[Math.floor(r() * cols.length)], ph: r() * 10, o: 0.22 + r() * 0.4 }))
  }, [lite])
  const refs = useRef<(THREE.Sprite | null)[]>([])
  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    items.forEach((b, i) => {
      const sp = refs.current[i]
      if (!sp) return
      ;(sp.material as THREE.SpriteMaterial).opacity = b.o * (0.55 + 0.45 * Math.sin(t * 0.8 + b.ph))
    })
  })
  return (
    <group>
      {items.map((b, i) => (
        <sprite key={i} ref={(el) => { refs.current[i] = el }} position={[b.x, b.y, b.z]} scale={[b.s, b.s, 1]}>
          <spriteMaterial map={tex} color={b.c} transparent opacity={b.o} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
        </sprite>
      ))}
    </group>
  )
}

/** Light cold fog tint and a little extra blue fill light so the snow reads as snow, not as grey. */
function WinterLight() {
  useEffect(() => {
    document.documentElement.dataset.xmas = '1'
    return () => { delete document.documentElement.dataset.xmas }
  }, [])
  return <hemisphereLight args={['#a9c4ff', '#33405c', 0.35]} />
}

export default function GardenChristmas() {
  return (
    <>
      <WinterLight />
      <Twinkle />
      <SnowCover />
      <TreeCaps />
      <Forest />
      <Garlands />
      <Bokeh />
      {/* big tree with gifts, a snowman and smaller decorated trees */}
      <XmasTree x={5.4} z={-1.8} s={1.25} big />
      <XmasTree x={-6.4} z={1.2} s={0.95} />
      <XmasTree x={-7.4} z={-5.1} s={0.9} />
      <XmasTree x={-3.0} z={-5.2} s={0.8} />
      <XmasTree x={3.0} z={-5.2} s={0.8} />
      <XmasTree x={7.6} z={-5.0} s={0.9} />
      <Gifts />
      <Snowman x={-2.7} z={-0.3} />
      <Snowfall />
    </>
  )
}
