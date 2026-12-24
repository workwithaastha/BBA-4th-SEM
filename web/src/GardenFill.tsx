import { useFrame } from '@react-three/fiber'
import { useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { bulbGeo, getBulbMats, GiftTap, Snowman, XMAS } from './GardenChristmas'
import { LampPost, Mushrooms } from './GardenExtras'
import { useLite } from './perf'

/** Fills every corner the camera can reach while orbiting the garden: patches of tulips, roses and sunflowers out to the
 *  edges and behind the fence, grass, and - in the Christmas season - decorated trees, snowmen, gifts, snow drifts and
 *  strings of lights. Flowers are drawn in a handful of instanced meshes, so the whole carpet stays cheap. */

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

/* ---------- gentle wind in the vertex shader (world-space, so stems, blooms and heads move together) ---------- */
const wind = { value: 0 }
function swayMat<T extends THREE.MeshStandardMaterial>(m: T, amp: number): T {
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uWind = wind
    sh.uniforms.uAmp = { value: amp }
    sh.vertexShader =
      'uniform float uWind;\nuniform float uAmp;\n' +
      sh.vertexShader.replace(
        '#include <project_vertex>',
        `vec4 mvPosition = vec4( transformed, 1.0 );
mvPosition = instanceMatrix * mvPosition;
float swPh = instanceMatrix[3].x * 0.7 + instanceMatrix[3].z * 0.5;
float swK = max(mvPosition.y, 0.0) * uAmp;
mvPosition.x += sin(uWind * 1.4 + swPh) * swK;
mvPosition.z += cos(uWind * 1.1 + swPh * 1.3) * swK * 0.6;
mvPosition = modelViewMatrix * mvPosition;
gl_Position = projectionMatrix * mvPosition;`,
      )
  }
  m.customProgramCacheKey = () => 'sway' + amp
  return m
}

const paint = (g: THREE.BufferGeometry, hex: string) => {
  const c = new THREE.Color(hex)
  const n = g.attributes.position.count
  const a = new Float32Array(n * 3)
  for (let i = 0; i < n; i++) {
    a[i * 3] = c.r
    a[i * 3 + 1] = c.g
    a[i * 3 + 2] = c.b
  }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3))
  return g
}
const place = (g: THREE.BufferGeometry, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) => {
  const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz))
  return g.applyMatrix4(m)
}

/* ---------- shared geometry / materials ---------- */
type Geos = { tulipStem: THREE.BufferGeometry; tulipBloom: THREE.BufferGeometry; sunStem: THREE.BufferGeometry; sunHead: THREE.BufferGeometry; bush: THREE.BufferGeometry; rose: THREE.BufferGeometry; tuft: THREE.BufferGeometry; mound: THREE.BufferGeometry }
let geos: Geos | null = null
const getGeos = (): Geos => {
  if (geos) return geos
  const leaf = (r: number, h: number, seg: number) => new THREE.ConeGeometry(r, h, seg)
  const tulipStem = mergeGeometries([
    paint(place(new THREE.CylinderGeometry(0.022, 0.028, 0.9, 6), 0, 0.45, 0), '#3f8f4f'),
    paint(place(leaf(0.07, 0.62, 5), -0.1, 0.28, 0, 0, 0, 0.45, 1, 1, 0.22), '#357f44'),
    paint(place(leaf(0.07, 0.62, 5), 0.1, 0.28, 0, 0, 0, -0.45, 1, 1, 0.22), '#357f44'),
  ])!
  const tulipBloom = new THREE.SphereGeometry(0.15, 10, 8)
  const sunStem = mergeGeometries([
    paint(place(new THREE.CylinderGeometry(0.045, 0.06, 2.6, 7), 0, 1.3, 0), '#3d8a47'),
    paint(place(new THREE.SphereGeometry(0.26, 8, 6), -0.22, 0.9, 0, 0, 0, 0.8, 1, 1, 0.18), '#2f7a3c'),
    paint(place(new THREE.SphereGeometry(0.26, 8, 6), 0.22, 1.3, 0, 0, 0, -0.8, 1, 1, 0.18), '#2f7a3c'),
  ])!
  const parts: THREE.BufferGeometry[] = [
    paint(place(new THREE.CylinderGeometry(0.28, 0.3, 0.1, 18), 0, 0, 0, Math.PI / 2), '#4a2c14'),
    paint(place(new THREE.CylinderGeometry(0.15, 0.17, 0.03, 14), 0, 0, 0.055, Math.PI / 2), '#2a190b'),
  ]
  for (let i = 0; i < 38; i++) {
    const layer = i < 22 ? 0 : 1
    const n = layer ? 16 : 22
    const k = layer ? i - 22 : i
    const a = (k / n) * Math.PI * 2 + layer * 0.14
    const r = 0.37 - layer * 0.03
    parts.push(paint(place(new THREE.ConeGeometry(0.075, 0.34, 4), Math.cos(a) * r, Math.sin(a) * r, layer ? -0.01 : 0, 0, 0, a - Math.PI / 2, 1, layer ? 0.9 : 1.1, 0.4), layer ? '#ffb000' : '#ffc928'))
  }
  const sunHead = place(mergeGeometries(parts)!, 0, 0, 0.08)
  sunHead.rotateX(-0.35)
  const bush = mergeGeometries([
    paint(place(new THREE.SphereGeometry(0.4, 10, 8), 0, 0.3, 0, 0, 0, 0, 1.1, 0.75, 1.1), '#1f5a33'),
    paint(place(new THREE.SphereGeometry(0.28, 8, 6), 0.3, 0.26, 0.1, 0, 0, 0, 1, 0.8, 1), '#256b3b'),
    paint(place(new THREE.SphereGeometry(0.28, 8, 6), -0.28, 0.24, -0.12, 0, 0, 0, 1, 0.8, 1), '#1b4f2d'),
  ])!
  // a rose: round bloom, a darker folded centre and a ring of petals (grey vertex colours shade the instance colour)
  const roseParts: THREE.BufferGeometry[] = [paint(new THREE.SphereGeometry(0.1, 10, 8), '#ffffff'), paint(place(new THREE.SphereGeometry(0.062, 8, 6), 0, 0.075, 0), '#9a9a9a')]
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2
    roseParts.push(paint(place(new THREE.SphereGeometry(0.055, 8, 6), Math.cos(a) * 0.092, 0.01, Math.sin(a) * 0.092, 0, 0, 0, 1, 0.8, 1), i % 2 ? '#e6e6e6' : '#ffffff'))
  }
  const rose = mergeGeometries(roseParts)!
  const tuft = new THREE.ConeGeometry(0.05, 0.3, 4).translate(0, 0.15, 0)
  const mound = new THREE.SphereGeometry(1, 12, 8)
  return (geos = { tulipStem, tulipBloom, sunStem, sunHead, bush, rose, tuft, mound })
}

let mats: { tStem: THREE.MeshStandardMaterial; tBloom: THREE.MeshStandardMaterial; sStem: THREE.MeshStandardMaterial; sHead: THREE.MeshStandardMaterial; bush: THREE.MeshStandardMaterial; rose: THREE.MeshStandardMaterial; tuft: THREE.MeshStandardMaterial; snow: THREE.MeshStandardMaterial; bulb: THREE.MeshBasicMaterial; ball: THREE.MeshStandardMaterial; green: THREE.MeshStandardMaterial; cap: THREE.MeshStandardMaterial; trunk: THREE.MeshStandardMaterial; star: THREE.MeshStandardMaterial } | null = null
const getMats = () =>
  (mats ??= {
    tStem: swayMat(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 }), 0.07),
    tBloom: swayMat(new THREE.MeshStandardMaterial({ roughness: 0.55 }), 0.07),
    sStem: swayMat(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 }), 0.018),
    sHead: swayMat(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, emissive: '#ffb400', emissiveIntensity: 0.12 }), 0.018),
    bush: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }),
    rose: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4 }),
    tuft: swayMat(new THREE.MeshStandardMaterial({ roughness: 1 }), 0.15),
    snow: new THREE.MeshStandardMaterial({ color: '#f2f7ff', roughness: 1 }),
    bulb: new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false, vertexColors: true }),
    ball: new THREE.MeshStandardMaterial({ metalness: 0.7, roughness: 0.25 }),
    green: new THREE.MeshStandardMaterial({ color: '#1d6a3d', roughness: 1 }),
    cap: new THREE.MeshStandardMaterial({ color: '#f4f8ff', roughness: 1 }),
    trunk: new THREE.MeshStandardMaterial({ color: '#4a3426', roughness: 1 }),
    star: new THREE.MeshStandardMaterial({ color: '#ffe27a', emissive: '#ffc43a', emissiveIntensity: 2.4 }),
  })

/* ---------- instanced mesh helper (never raycast: hundreds of instances would slow every pointer move) ---------- */
const noRay = () => null
function Inst({ geo, mat, items, colors }: { geo: THREE.BufferGeometry; mat: THREE.Material; items: THREE.Matrix4[]; colors?: string[] }) {
  const ref = useRef<THREE.InstancedMesh>(null)
  useLayoutEffect(() => {
    const m = ref.current
    if (!m) return
    const c = new THREE.Color()
    items.forEach((mx, i) => {
      m.setMatrixAt(i, mx)
      if (colors) m.setColorAt(i, c.set(colors[i]))
    })
    m.instanceMatrix.needsUpdate = true
    if (m.instanceColor) m.instanceColor.needsUpdate = true
  }, [items, colors])
  if (!items.length) return null
  return <instancedMesh key={items.length} ref={ref} args={[geo, mat, items.length]} frustumCulled={false} raycast={noRay} />
}

const M = (x: number, y: number, z: number, sx: number, sy: number, sz: number, ry = 0) =>
  new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, 0)), new THREE.Vector3(sx, sy, sz))

const TULIPS = ['#e63946', '#ff7aa8', '#ffd23f', '#ff8a3d', '#f4f1ea', '#c77dff', '#ff5d8f']
const ROSES = ['#d90429', '#ff4d6d', '#f8f1e8', '#ffb703', '#ff7b54', '#c77dff', '#ff85a1']
const BULB_HEX = ['#ff3b3b', '#ffd23f', '#3ddc84', '#4aa3ff', '#ff7ad9', '#ffffff']

/* ---------- layout ---------- */
const SIDE_TREES: [number, number, number][] = [
  [12.6, 3.6, 1.0],
  [10.2, 1.8, 1.0],
  [15, 0.5, 1.2],
  [19.5, 2, 1.1],
  [17, -3, 1.3],
  [20, -7, 1.4],
  [10.5, -7.5, 1.2],
]
const BACK_TREES: [number, number, number][] = [[-5.5, -7.8, 1.3], [0, -8.2, 1.5], [5.5, -7.8, 1.3]]
const STRAND_PAIRS: [number, number][] = [[0, 1], [1, 2], [2, 4], [2, 3], [4, 5]]

type Layout = ReturnType<typeof makeLayout>
function makeLayout(lite: boolean) {
  const r = rng(404)
  const blocks: [number, number, number][] = [
    // things that already stand in the garden
    [-7.4, -5.1, 1.5], [7.6, -5.0, 1.5], [-6.4, 1.2, 1.3], [-12.5, -2.5, 1.6], [-14, -5, 1.6], [12.5, -3, 1.6], [14, -5.5, 1.6],
  ]
  const trees: { x: number; z: number; s: number }[] = []
  const snowmen: { x: number; z: number; ry: number }[] = []
  const gifts: { x: number; z: number; w: number; h: number; d: number; c: string; rib: string; ry: number }[] = []
  const posts: [number, number][] = [[-11, 4.5], [11, 4.5], [-15, -1.5], [15, -1.5], [-8.2, -8], [8.2, -8]]
  const shrooms: [number, number][] = [[-12, 5.2], [12, 5.5], [-16, 1.5], [16.5, 1], [-9, -9.5], [9.5, -9.5]]
  const strands: { a: [number, number]; b: [number, number] }[] = []
  if (XMAS) {
    for (const sg of [-1, 1]) {
      SIDE_TREES.forEach(([x, z, s]) => trees.push({ x: sg * x, z, s }))
      STRAND_PAIRS.forEach(([i, j]) => strands.push({ a: [sg * SIDE_TREES[i][0], SIDE_TREES[i][1]], b: [sg * SIDE_TREES[j][0], SIDE_TREES[j][1]] }))
    }
    BACK_TREES.forEach(([x, z, s]) => trees.push({ x, z, s }))
    strands.push({ a: [-10.5, -7.5], b: [-5.5, -7.8] }, { a: [-5.5, -7.8], b: [0, -8.2] }, { a: [0, -8.2], b: [5.5, -7.8] }, { a: [5.5, -7.8], b: [10.5, -7.5] })
    // the mirror image of the first side tree sits at -10.5 / -7.5, which is also where a back strand starts: fine, they share a tree
    for (const [x, z, s] of [[-10.2, 3.2, 0], [10.2, 3.8, 0], [-13.5, -0.8, 0], [13.5, -1.2, 0], [-7.8, -8.6, 0], [7.8, -8.8, 0]]) snowmen.push({ x, z, ry: Math.atan2(-x, 12 - z) + (r() - 0.5) * 0.5 + (s as number) })
    const col = ['#d62839', '#2a9d8f', '#7b2cbf', '#ffd23f', '#4aa3ff', '#ff7ad9', '#f4a261']
    const rib = ['#ffd23f', '#f4f1ea', '#ffd23f', '#d62839', '#ffffff', '#f4f1ea', '#264653']
    trees.forEach((t, i) => {
      if (lite && i % 2) return
      const n = 2 + (i % 2)
      for (let k = 0; k < n; k++) {
        const a = r() * 6.28
        const d = 0.9 * t.s + 0.35 + r() * 0.5
        const sz = 0.26 + r() * 0.26
        const c = Math.floor(r() * col.length)
        gifts.push({ x: t.x + Math.cos(a) * d, z: t.z + Math.sin(a) * d * 0.8 + 0.4, w: sz, h: sz * 0.85, d: sz, c: col[c], rib: rib[c], ry: r() * 3 })
      }
    })
    trees.forEach((t) => blocks.push([t.x, t.z, 1.3 * t.s]))
    snowmen.forEach((t) => blocks.push([t.x, t.z, 0.8]))
    gifts.forEach((g) => blocks.push([g.x, g.z, 0.4]))
  }
  posts.forEach(([x, z]) => blocks.push([x, z, 0.6]))
  shrooms.forEach(([x, z]) => blocks.push([x, z, 0.9]))

  /* plants */
  const free = (x: number, z: number, rad: number) => {
    for (const [bx, bz, br] of blocks) if (Math.hypot(x - bx, z - bz) < br + rad) return false
    return true
  }
  const inRegion = (x: number, z: number) => {
    if (x < -25 || x > 25 || z < -16.5 || z > 5) return false
    if (Math.abs(x) < 7.3 && z > -6.6) return false // the garden proper
    if (Math.abs(x) > 6.9 && Math.abs(x) < 9 && z > -3.6 && z < 6.4) return false // hedges
    return true
  }
  const taken = new Set<string>()
  const cell = (x: number, z: number) => `${Math.round(x / 0.55)},${Math.round(z / 0.55)}`
  const tulips: { x: number; z: number; s: number; ry: number; c: string }[] = []
  const suns: { x: number; z: number; h: number; ry: number }[] = []
  const roses: { x: number; z: number; s: number; ry: number; blooms: { x: number; y: number; z: number; c: string; s: number }[] }[] = []
  const tufts: { x: number; z: number; s: number; ry: number; c: string }[] = []
  const mkRose = (x: number, z: number, col: string, s: number) => {
    const blooms = Array.from({ length: 13 }, () => {
      const a = r() * 6.28
      const e = 0.05 + r() * 0.95
      return { x: Math.cos(a) * 0.44 * Math.cos(e) * s, y: (0.3 + 0.36 * Math.sin(e)) * s, z: Math.sin(a) * 0.44 * Math.cos(e) * s, c: r() < 0.85 ? col : ROSES[Math.floor(r() * ROSES.length)], s: s * (0.7 + r() * 0.25) }
    })
    return { x, z, s, ry: r() * 6, blooms }
  }
  // rose borders inside the garden: down both hedges and in front of the fence
  const border: [number, number][] = []
  for (let i = 0; i < 7; i++) border.push([-6.5, 4.6 - i * 1.25], [6.5, 4.6 - i * 1.25])
  for (let i = 0; i < 9; i++) if (Math.abs(-6 + i * 1.5) > 0.9) border.push([-6 + i * 1.5, -5.5])
  border.push([-2.6, 4.9], [-3.9, 5.3], [-5.2, 5.4], [2.6, 4.9], [5.2, 5.4], [-2.2, 3.4], [2.3, 3.5])
  border.filter(([x, z]) => free(x, z, 0.3)).forEach(([x, z], i) => roses.push(mkRose(x, z, ROSES[i % ROSES.length], 0.9 + r() * 0.3)))
  const attempts = lite ? 900 : 2000
  const field = (x: number, z: number) => Math.abs(Math.sin(Math.floor(x / 3.2) * 12.9898 + Math.floor(z / 3.2) * 78.233) * 43758.5453) % 1
  for (let i = 0; i < attempts; i++) {
    const x = (r() - 0.5) * 50
    const z = -16.5 + r() * 21.5
    if (!inRegion(x, z)) continue
    const k = cell(x, z)
    if (taken.has(k)) continue
    const f = field(x, z)
    const q = r()
    // each patch of ground has its own mix
    const kind = f < 0.28 ? (q < 0.6 ? 't' : q < 0.92 ? 'r' : 's') : f < 0.5 ? (q < 0.8 ? 'r' : q < 0.97 ? 't' : 's') : f < 0.75 ? (q < 0.4 ? 's' : q < 0.7 ? 'r' : 't') : q < 0.4 ? 't' : q < 0.8 ? 'r' : 's'
    const rad = kind === 'r' ? 0.65 : kind === 's' ? 0.35 : 0.1
    if (!free(x, z, rad)) continue
    taken.add(k)
    if (kind === 'r') {
      for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) taken.add(`${Math.round(x / 0.55) + dx},${Math.round(z / 0.55) + dz}`)
      roses.push(mkRose(x, z, ROSES[Math.floor(f * 97) % ROSES.length], 1.1 + r() * 0.8))
    } else if (kind === 's') {
      const near = z > 2 ? 0.65 : 1
      suns.push({ x, z, h: (2.3 + r() * 1.1) * near, ry: Math.atan2(-x, 12 - z) + (r() - 0.5) * 0.7 })
    } else {
      const base = TULIPS[Math.floor(f * 53) % TULIPS.length]
      tulips.push({ x, z, s: 0.8 + r() * 0.5, ry: r() * 6, c: r() < 0.75 ? base : TULIPS[Math.floor(r() * TULIPS.length)] })
    }
  }
  const GR = ['#2c5e3c', '#357a47', '#24503a', '#3a8a4c']
  for (let i = 0; i < (lite ? 320 : 900); i++) {
    const x = (r() - 0.5) * 50
    const z = -16.5 + r() * 21.5
    if (!inRegion(x, z)) continue
    tufts.push({ x, z, s: 0.7 + r() * 1.1, ry: r() * 6, c: GR[Math.floor(r() * GR.length)] })
  }
  const mounds: { x: number; z: number; s: number; ry: number }[] = []
  if (XMAS) {
    for (let i = 0; i < (lite ? 40 : 90); i++) {
      const x = (r() - 0.5) * 50
      const z = -16.5 + r() * 21.5
      if (!inRegion(x, z)) continue
      mounds.push({ x, z, s: 0.35 + r() * 0.7, ry: r() * 3 })
    }
  }
  return { trees, snowmen, gifts, posts, shrooms, strands, tulips, suns, roses, tufts, mounds }
}

/* ---------- Christmas bits ---------- */
const LAY = [0, 1, 2, 3].map((i) => ({ y: 0.5 + i * 0.62, r: 1.05 - i * 0.2, h: 1.15 }))
const coneUnit = new THREE.ConeGeometry(1, 1, 10)
const trunkGeo = new THREE.CylinderGeometry(0.12, 0.18, 0.6, 8)
const starGeo = new THREE.OctahedronGeometry(0.16, 0)

function FarTree({ x, z, s }: { x: number; z: number; s: number }) {
  const m = getMats()
  const star = useRef<THREE.Mesh>(null)
  useFrame(({ clock }) => {
    if (star.current) star.current.rotation.y = clock.elapsedTime * 0.8
  })
  const top = (LAY[3].y + LAY[3].h) * s
  return (
    <group position={[x, 0, z]}>
      <mesh geometry={trunkGeo} material={m.trunk} position={[0, 0.25 * s, 0]} scale={s} />
      {LAY.map((l, i) => (
        <group key={i} position={[0, l.y * s, 0]}>
          <mesh geometry={coneUnit} material={m.green} position={[0, (l.h * s) / 2, 0]} scale={[l.r * s, l.h * s, l.r * s]} />
          <mesh geometry={coneUnit} material={m.cap} position={[0, l.h * s * 0.8, 0]} scale={[l.r * s * 0.424, l.h * s * 0.4, l.r * s * 0.424]} />
        </group>
      ))}
      <mesh ref={star} geometry={starGeo} material={m.star} position={[0, top + 0.12 * s, 0]} scale={s} />
    </group>
  )
}

/** All baubles and bulbs of every far tree in two instanced meshes. */
function TreeLights({ trees }: { trees: Layout['trees'] }) {
  const m = getMats()
  const { bulbs, balls, bc, lc } = useMemo(() => {
    const r = rng(55)
    const bulbs: THREE.Matrix4[] = []
    const balls: THREE.Matrix4[] = []
    const bc: string[] = []
    const lc: string[] = []
    trees.forEach((t) => {
      const bs = Math.max(t.s, 0.6)
      LAY.forEach((l, i) => {
        const count = 9 - i * 2
        for (let k = 0; k < count; k++) {
          const a = (k / count) * Math.PI * 2 + r() * 0.5
          const u = 0.25 + r() * 0.5
          const rad = l.r * (1 - u) * 0.96 * t.s
          const px = t.x + Math.cos(a) * rad
          const py = (l.y + u * l.h) * t.s
          const pz = t.z + Math.sin(a) * rad
          const col = BULB_HEX[Math.floor(r() * BULB_HEX.length)]
          if (r() > 0.62) {
            balls.push(M(px, py, pz, bs * 1.7, bs * 1.7, bs * 1.7))
            bc.push(col)
          } else {
            bulbs.push(M(px, py, pz, bs, bs, bs))
            lc.push(col)
          }
        }
      })
    })
    return { bulbs, balls, bc, lc }
  }, [trees])
  const ballGeo = useMemo(() => new THREE.SphereGeometry(0.05, 10, 8), [])
  useFrame(({ clock }) => {
    const k = 1.0 + 0.3 * Math.sin(clock.elapsedTime * 2.2)
    m.bulb.color.setScalar(k)
  })
  return (
    <>
      <Inst geo={bulbGeo} mat={m.bulb} items={bulbs} colors={lc} />
      <Inst geo={ballGeo} mat={m.ball} items={balls} colors={bc} />
    </>
  )
}

/** Strings of lights hung between the far trees, one instanced mesh per colour so the shared Twinkle animation drives them. */
function LightStrands({ strands }: { strands: Layout['strands'] }) {
  const bm = getBulbMats()
  const groups = useMemo(() => {
    const out: THREE.Matrix4[][] = bm.map(() => [])
    strands.forEach((st, si) => {
      const len = Math.hypot(st.b[0] - st.a[0], st.b[1] - st.a[1])
      const n = Math.max(6, Math.round(len * 3.2))
      for (let i = 0; i <= n; i++) {
        const u = i / n
        const x = st.a[0] + (st.b[0] - st.a[0]) * u
        const z = st.a[1] + (st.b[1] - st.a[1]) * u
        const y = 2.3 - Math.sin(u * Math.PI) * 0.55
        out[(i + si) % bm.length].push(M(x, y, z, 1.7, 1.7, 1.7))
      }
    })
    return out
  }, [strands, bm])
  return (
    <>
      {groups.map((g, i) => (
        <Inst key={i} geo={bulbGeo} mat={bm[i]} items={g} />
      ))}
    </>
  )
}

export default function GardenFill() {
  const lite = useLite()
  const L = useMemo(() => makeLayout(lite), [lite])
  const g = getGeos()
  const m = getMats()
  useFrame(({ clock }) => {
    wind.value = clock.elapsedTime
  })
  const d = useMemo(() => {
    const tStem = L.tulips.map((t) => M(t.x, 0, t.z, t.s, t.s, t.s, t.ry))
    const tBloom = L.tulips.map((t) => M(t.x, 0.97 * t.s, t.z, t.s * 0.9, t.s * 1.35, t.s * 0.9, t.ry))
    const tCol = L.tulips.map((t) => '#' + new THREE.Color(t.c).multiplyScalar(1.15).getHexString())
    const sStem = L.suns.map((s) => {
      const k = s.h / 2.6
      return M(s.x, 0, s.z, k, k, k, s.ry)
    })
    const sHead = L.suns.map((s) => {
      const k = s.h / 2.6
      return M(s.x, s.h, s.z, k * 1.8, k * 1.8, k * 1.8, s.ry)
    })
    const bush = L.roses.map((b) => M(b.x, 0, b.z, b.s, b.s, b.s, b.ry))
    const roseM: THREE.Matrix4[] = []
    const roseC: string[] = []
    L.roses.forEach((b) =>
      b.blooms.forEach((o) => {
        roseM.push(M(b.x + o.x, o.y, b.z + o.z, o.s, o.s * 0.85, o.s))
        roseC.push(o.c)
      }),
    )
    const tuft = L.tufts.map((t) => M(t.x, 0, t.z, t.s, t.s, t.s, t.ry))
    const tuftC = L.tufts.map((t) => t.c)
    const mound = L.mounds.map((t) => M(t.x, 0, t.z, t.s * 1.2, t.s * 0.28, t.s, t.ry))
    return { tStem, tBloom, tCol, sStem, sHead, bush, roseM, roseC, tuft, tuftC, mound }
  }, [L])
  return (
    <>
      <Inst geo={g.tuft} mat={m.tuft} items={d.tuft} colors={d.tuftC} />
      <Inst geo={g.tulipStem} mat={m.tStem} items={d.tStem} />
      <Inst geo={g.tulipBloom} mat={m.tBloom} items={d.tBloom} colors={d.tCol} />
      <Inst geo={g.sunStem} mat={m.sStem} items={d.sStem} />
      <Inst geo={g.sunHead} mat={m.sHead} items={d.sHead} />
      <Inst geo={g.bush} mat={m.bush} items={d.bush} />
      <Inst geo={g.rose} mat={m.rose} items={d.roseM} colors={d.roseC} />
      {L.posts.map(([x, z], i) => (
        <LampPost key={i} x={x} z={z} />
      ))}
      {L.shrooms.map(([x, z], i) => (
        <Mushrooms key={i} x={x} z={z} />
      ))}
      {XMAS && (
        <>
          <Inst geo={g.mound} mat={m.snow} items={d.mound} />
          {L.trees.map((t, i) => (
            <FarTree key={i} {...t} />
          ))}
          <TreeLights trees={L.trees} />
          <LightStrands strands={L.strands} />
          {L.snowmen.map((s, i) => (
            <Snowman key={i} {...s} />
          ))}
          {L.gifts.map((gf, i) => (
            <GiftTap key={i} s={1.7} {...gf} />
          ))}
        </>
      )}
    </>
  )
}
