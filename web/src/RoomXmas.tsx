import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useLite } from './perf'
import { glowTexture } from './textures'
import { bulbGeo, getBulbMats, GiftTap, Twinkle, XmasTree } from './GardenChristmas'

/** Christmas inside the desk room: twinkling string lights round the window and curtains, a tabletop tree, two tiny trees on
 *  the sill, a strip of lights over the wall, and gift spots on the desk. Shown only in the Christmas season. */
const WALL_Z = -3.1
const OPEN = { x0: -1.0, x1: 3.4, y0: 0.7, y1: 3.1 }

type P = [number, number, number]

/** A string of bulbs along a curve of points (linear interpolation between waypoints, with an optional sag per segment). */
function Strand({ pts, n, sag = 0, offset = 0, scale = 2.2 }: { pts: P[]; n: number; sag?: number; offset?: number; scale?: number }) {
  const mats = getBulbMats()
  const bulbs = useMemo(() => {
    const out: { p: P; c: number }[] = []
    const segs = pts.length - 1
    for (let i = 0; i <= n; i++) {
      const u = (i / n) * segs
      const k = Math.min(segs - 1, Math.floor(u))
      const f = u - k
      const a = pts[k]
      const b = pts[k + 1]
      out.push({ p: [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f - Math.sin(f * Math.PI) * sag, a[2] + (b[2] - a[2]) * f], c: (i + offset) % mats.length })
    }
    return out
  }, [pts, n, sag, offset, mats.length])
  return (
    <group>
      {bulbs.map((b, i) => (
        <mesh key={i} position={b.p} geometry={bulbGeo} material={mats[b.c]} scale={scale} />
      ))}
    </group>
  )
}


/** "Deepti" with a little heart, glowing in pink - drawn once on a canvas. */
function nameTexture() {
  const c = document.createElement('canvas')
  c.width = 640
  c.height = 320
  const g = c.getContext('2d')!
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.font = 'italic 700 140px "Segoe Script", "Brush Script MT", "Snell Roundhand", cursive'
  g.shadowColor = '#ff1f6e'
  g.shadowBlur = 30
  g.lineJoin = 'round'
  g.lineWidth = 16
  g.strokeStyle = '#c4104f'
  g.strokeText('Deepti', 320, 105)
  g.shadowBlur = 0
  g.fillStyle = '#fff4f8'
  g.fillText('Deepti', 320, 105)
  // heart under the name
  g.shadowColor = '#ff2f7a'
  g.shadowBlur = 26
  g.fillStyle = '#ff5c98'
  g.beginPath()
  const cx = 320
  const cy = 238
  const k = 3.6
  for (let i = 0; i <= 80; i++) {
    const t = (i / 80) * Math.PI * 2
    const x = 16 * Math.sin(t) ** 3
    const y = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)
    if (i) g.lineTo(cx + x * k, cy - y * k)
    else g.moveTo(cx + x * k, cy - y * k)
  }
  g.closePath()
  g.fill()
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  return t
}

function HeartName({ x, y, z, w }: { x: number; y: number; z: number; w: number }) {
  const tex = useMemo(nameTexture, [])
  const mat = useRef<THREE.SpriteMaterial>(null)
  useFrame(({ clock }) => {
    if (mat.current) mat.current.opacity = 0.82 + 0.18 * Math.sin(clock.elapsedTime * 2.4)
  })
  return (
    <sprite position={[x, y, z]} scale={[w, w / 2, 1]}>
      <spriteMaterial ref={mat} map={tex} transparent depthWrite={false} toneMapped={false} />
    </sprite>
  )
}

/** A heart of red and pink twinkling bulbs on the wall, with a soft pink halo and a real light so it shines on the wall. */
function HeartLights({ cx, cy, z, size, lite }: { cx: number; cy: number; z: number; size: number; lite: boolean }) {
  const mats = getBulbMats()
  const glow = useMemo(() => glowTexture(), [])
  const pts = useMemo(() => {
    const n = 30
    return Array.from({ length: n }, (_, i) => {
      const t = (i / n) * Math.PI * 2
      const x = 16 * Math.sin(t) ** 3
      const y = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)
      return { p: [cx + (x / 17) * size, cy + ((y + 2.5) / 17) * size, z] as P, c: i % 2 ? 4 : 0 }
    })
  }, [cx, cy, z, size])
  return (
    <group>
      {pts.map((b, i) => (
        <group key={i}>
          <mesh position={b.p} geometry={bulbGeo} material={mats[b.c]} scale={1.7} />
          <sprite position={[b.p[0], b.p[1] - 0.05, b.p[2] + 0.02]} scale={[0.28, 0.28, 1]}>
            <spriteMaterial map={glow} color={b.c ? '#ff7ab0' : '#ff4040'} transparent opacity={0.16} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
          </sprite>
        </group>
      ))}
      <sprite position={[cx, cy, z - 0.02]} scale={[size * 2.6, size * 2.6, 1]}>
        <spriteMaterial map={glow} color="#ff4f8a" transparent opacity={0.55} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
      </sprite>
      {!lite && <pointLight position={[cx, cy, z + 0.6]} color="#ff5f98" intensity={3} distance={5} decay={2} />}
    </group>
  )
}

export default function RoomXmas() {
  const lite = useLite()
  const zL = WALL_Z + 0.62 // just in front of the curtains
  // along the curtain rod, in swags
  const rod: P[] = [[-3.4, 3.15, zL], [-2.3, 3.15, zL], [-1.1, 3.15, zL], [0.1, 3.15, zL], [1.2, 3.15, zL], [2.3, 3.15, zL], [3.5, 3.15, zL], [4.6, 3.15, zL]]
  // down the inner edge of each curtain
  const left: P[] = [[-1.5, 3.15, zL], [-1.35, 2.4, zL], [-1.55, 1.6, zL], [-1.4, 0.95, zL]]
  const right: P[] = [[3.8, 3.15, zL], [3.95, 2.4, zL], [3.75, 1.6, zL], [3.9, 0.95, zL]]
  // swags over the bare wall on both sides
  const wallL: P[] = [[-5.2, 2.6, WALL_Z + 0.2], [-4.0, 3.5, WALL_Z + 0.2], [-2.8, 2.9, WALL_Z + 0.2], [-1.9, 3.6, WALL_Z + 0.2]]
  const wallR: P[] = [[4.3, 3.6, WALL_Z + 0.2], [5.2, 2.9, WALL_Z + 0.2], [6.2, 3.5, WALL_Z + 0.2], [7.2, 2.6, WALL_Z + 0.2]]
  // around the window frame itself
  const frame: P[] = [[OPEN.x0 - 0.1, OPEN.y0 - 0.1, WALL_Z + 0.3], [OPEN.x0 - 0.1, OPEN.y1 + 0.1, WALL_Z + 0.3], [OPEN.x1 + 0.1, OPEN.y1 + 0.1, WALL_Z + 0.3], [OPEN.x1 + 0.1, OPEN.y0 - 0.1, WALL_Z + 0.3]]
  return (
    <group>
      <Twinkle />
      <Strand pts={rod} n={46} sag={0.28} />
      <Strand pts={left} n={18} sag={0.06} offset={2} />
      <Strand pts={right} n={18} sag={0.06} offset={4} />
      <Strand pts={wallL} n={30} sag={0.35} offset={1} />
      <Strand pts={wallR} n={30} sag={0.35} offset={3} />
      <Strand pts={frame} n={40} offset={5} scale={1.8} />
      <HeartLights cx={4.3} cy={2.1} z={WALL_Z + 0.85} size={1.25} lite={lite} />
      <HeartName x={4.3} y={2.15} z={WALL_Z + 0.9} w={1.7} />
      {/* tabletop trees */}
      <XmasTree x={2.9} z={-2.2} y={0.07} s={0.7} glow={!lite} />
      <XmasTree x={-3.55} z={-2.0} y={0.07} s={0.55} />
      {/* tiny trees on the window sill */}
      <XmasTree x={-0.3} z={-2.72} y={0.63} s={0.28} />
      <XmasTree x={3.3} z={-2.72} y={0.63} s={0.28} />
      {/* gift spots: a pile by the big tree, one at the front of the desk, one on the left */}
      {[
        { x: 3.0, z: -1.2, w: 0.34, h: 0.28, d: 0.34, c: '#d62839', rib: '#ffd23f', ry: 0.3 },
        { x: 3.9, z: -1.15, w: 0.26, h: 0.22, d: 0.26, c: '#2a9d8f', rib: '#f4f1ea', ry: -0.3 },
        { x: 3.5, z: -1.0, w: 0.22, h: 0.2, d: 0.22, c: '#ffd23f', rib: '#d62839', ry: 0.7 },
        { x: -3.0, z: 1.9, w: 0.42, h: 0.34, d: 0.42, c: '#7b2cbf', rib: '#ffd23f', ry: 0.2 },
        { x: -2.45, z: 2.05, w: 0.3, h: 0.26, d: 0.3, c: '#4aa3ff', rib: '#ffffff', ry: -0.4 },
        { x: -2.8, z: 2.35, w: 0.24, h: 0.2, d: 0.24, c: '#ff7ad9', rib: '#f4f1ea', ry: 0.8 },
        { x: 2.4, z: 2.1, w: 0.36, h: 0.3, d: 0.36, c: '#d62839', rib: '#f4f1ea', ry: 0.1 },
        { x: 3.0, z: 2.2, w: 0.26, h: 0.22, d: 0.26, c: '#2a9d8f', rib: '#ffd23f', ry: -0.5 },
      ].map((g, i) => (
        <group key={i} position={[0, 0.07, 0]}>
          <GiftTap s={1.6} {...g} />
        </group>
      ))}
      {/* a soft warm glow from the window lights */}
      {!lite && (
        <>
          <pointLight position={[1.2, 2.9, zL + 0.3]} color="#ffc98a" intensity={6} distance={7} decay={2} />
          <pointLight position={[-2.6, 2.6, zL + 0.3]} color="#ffb870" intensity={4} distance={5} decay={2} />
          <pointLight position={[4.0, 2.6, zL + 0.3]} color="#ffb870" intensity={4} distance={5} decay={2} />
          <pointLight position={[-3.55, 1.4, -1.2]} color="#ffb870" intensity={2.5} distance={3.5} decay={2} />
        </>
      )}
    </group>
  )
}
