import { Sparkles } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import { Moon, Sun } from './Extras'
import { useLite } from './perf'
import { skyTexture, streakTexture } from './textures'

/** Window geometry (world units). The wall sits behind the desk; the opening shows the outside view. */
const WALL_Z = -3.1
const OPEN = { x0: -1.0, x1: 3.4, y0: 0.7, y1: 3.1 }
const CX = (OPEN.x0 + OPEN.x1) / 2
const CY = (OPEN.y0 + OPEN.y1) / 2
const OW = OPEN.x1 - OPEN.x0
const OH = OPEN.y1 - OPEN.y0

/** Wind strength 0.3..1, comes in slow gusts. Shared by curtains, leaves and streaks. */
export const gust = (t: number) => 0.3 + 0.7 * (0.5 + 0.5 * Math.sin(t * 0.55) * Math.sin(t * 1.1 + 1.3))

function Wall({ night }: { night: boolean }) {
  const col = night ? '#3b3377' : '#ffd9ea'
  const parts: [number, number, number, number][] = [
    // [centerX, centerY, width, height]
    [(-18 + OPEN.x0) / 2, 4, OPEN.x0 + 18, 20],
    [(OPEN.x1 + 18) / 2, 4, 18 - OPEN.x1, 20],
    [CX, (OPEN.y0 - 8) / 2, OW, OPEN.y0 + 8],
    [CX, (OPEN.y1 + 14) / 2, OW, 14 - OPEN.y1],
  ]
  return (
    <group position={[0, 0, WALL_Z]}>
      {parts.map(([x, y, w, h], i) => (
        <mesh key={i} position={[x, y, 0]} castShadow receiveShadow>
          <boxGeometry args={[w, h, 0.3]} />
          <meshStandardMaterial color={col} roughness={0.95} />
        </mesh>
      ))}
    </group>
  )
}

function Frame() {
  const t = 0.1
  const cream = '#fff4fa'
  return (
    <group position={[0, 0, WALL_Z + 0.12]}>
      {[
        [CX, OPEN.y1 + t / 2, OW + t * 2, t],
        [CX, OPEN.y0 - t / 2, OW + t * 2, t],
        [OPEN.x0 - t / 2, CY, t, OH],
        [OPEN.x1 + t / 2, CY, t, OH],
        [CX, CY, 0.06, OH],
        [CX, CY + 0.2, OW, 0.06],
      ].map(([x, y, w, h], i) => (
        <mesh key={i} position={[x, y, 0]} castShadow receiveShadow>
          <boxGeometry args={[w, h, 0.16]} />
          <meshStandardMaterial color={cream} roughness={0.5} />
        </mesh>
      ))}
      {/* sill sticking out into the room */}
      <mesh position={[CX, OPEN.y0 - 0.12, 0.25]} castShadow receiveShadow>
        <boxGeometry args={[OW + 0.6, 0.1, 0.7]} />
        <meshStandardMaterial color={cream} roughness={0.45} />
      </mesh>
      {/* faint glass */}
      <mesh position={[CX, CY, -0.02]}>
        <planeGeometry args={[OW, OH]} />
        <meshPhysicalMaterial color="#cfe0ff" transparent opacity={0.07} roughness={0.05} clearcoat={1} depthWrite={false} />
      </mesh>
    </group>
  )
}

/** The painted world outside: sky, hills, the moon (or sun), drifting stars. */
function Outside({ night }: { night: boolean }) {
  const lite = useLite()
  const map = useMemo(() => skyTexture(night), [night])
  return (
    <group>
      <mesh position={[2, 2, -9]}>
        <planeGeometry args={[26, 8.7]} />
        <meshBasicMaterial map={map} toneMapped={false} />
      </mesh>
      {night ? <Moon position={[1.7, 2.35, -6.2]} scale={1.25} /> : <Sun position={[1.7, 2.3, -6.2]} scale={1.1} />}
      {!lite && <Sparkles count={night ? 40 : 14} scale={[7, 3, 1]} position={[1.6, 2, -5]} size={night ? 5 : 3} speed={0.3} color={night ? '#fff2a8' : '#ffffff'} />}
    </group>
  )
}

/** Soft curtain on one side of the window that billows in the gusts. */
function Curtain({ x, side, night }: { x: number; side: 1 | -1; night: boolean }) {
  const W = 1.2
  const H = 2.9
  const geo = useRef<THREE.PlaneGeometry>(null)
  const base = useRef<Float32Array | null>(null)
  useFrame(({ clock }) => {
    const g = geo.current
    if (!g) return
    const pos = g.attributes.position as THREE.BufferAttribute
    if (!base.current) base.current = Float32Array.from(pos.array as Float32Array)
    const b = base.current
    const t = clock.elapsedTime
    const w = gust(t)
    for (let i = 0; i < pos.count; i++) {
      const bx = b[i * 3]
      const by = b[i * 3 + 1]
      const h = 1 - (by + H / 2) / H // 0 at the rod, 1 at the bottom
      const pleat = Math.sin(bx * 16 + side) * 0.035
      const billow = w * (0.05 + 0.42 * h * h) * (0.65 + 0.35 * Math.sin(t * 2.1 + bx * 3 + h * 2))
      pos.setXYZ(i, bx + side * -1 * Math.sin(t * 1.7 + h * 3) * 0.05 * w * h, by, pleat + billow)
    }
    pos.needsUpdate = true
    g.computeVertexNormals()
  })
  return (
    <mesh position={[x, 3.25 - H / 2, WALL_Z + 0.35]} castShadow>
      <planeGeometry ref={geo} args={[W, H, 14, 22]} />
      <meshStandardMaterial color={night ? '#c9a8ff' : '#ff9ecb'} roughness={0.9} side={THREE.DoubleSide} />
    </mesh>
  )
}

function Rod({ night }: { night: boolean }) {
  return (
    <mesh position={[CX, 3.27, WALL_Z + 0.35]} rotation={[0, 0, Math.PI / 2]} castShadow>
      <cylinderGeometry args={[0.035, 0.035, OW + 1.2, 10]} />
      <meshStandardMaterial color={night ? '#e8d9ff' : '#ffffff'} roughness={0.3} metalness={0.5} />
    </mesh>
  )
}

const geoLeaf = new THREE.CircleGeometry(1, 10)

/** Petals / leaves carried by the wind: some outside the window, some drifting across the room. */
function Leaves({ night }: { night: boolean }) {
  const N = 20
  const refs = useRef<(THREE.Mesh | null)[]>([])
  const items = useMemo(
    () =>
      Array.from({ length: N }, (_, i) => {
        const inside = i >= 8
        const k = (i * 0.6180339) % 1
        return {
          inside,
          off: k * 14,
          y: inside ? 0.9 + ((i * 0.37) % 1) * 2.4 : 0.9 + ((i * 0.29) % 1) * 2.2,
          z: inside ? -2.6 + ((i * 0.53) % 1) * 3.6 : -4.4 - ((i * 0.41) % 1) * 1.2,
          sp: 0.55 + ((i * 0.71) % 1) * 0.6,
          ph: i * 1.7,
          size: 0.045 + ((i * 0.13) % 1) * 0.04,
          color: night ? ['#ffc2dd', '#ffe3f0', '#d8c7ff'][i % 3] : ['#ff9ecb', '#ffd1e6', '#9be3a8', '#ffe28a'][i % 4],
        }
      }),
    [night],
  )
  const travel = useRef(0)
  useFrame(({ clock }, dt) => {
    const t = clock.elapsedTime
    travel.current += dt * gust(t)
    items.forEach((it, i) => {
      const m = refs.current[i]
      if (!m) return
      const span = 14
      const x = 7 - ((travel.current * 2.2 * it.sp + it.off) % span)
      m.position.set(x, it.y + Math.sin(t * 1.4 + it.ph) * 0.35 + Math.sin(x * 0.8 + it.ph) * 0.15, it.z + Math.sin(t * 0.9 + it.ph) * 0.25)
      m.rotation.set(t * 2.4 + it.ph, t * 1.7 + it.ph * 0.5, t * 3 + it.ph)
    })
  })
  return (
    <>
      {items.map((it, i) => (
        <mesh key={i} ref={(el) => { refs.current[i] = el }} geometry={geoLeaf} scale={[it.size * 1.8, it.size, it.size]}>
          <meshStandardMaterial color={it.color} emissive={night ? it.color : '#000000'} emissiveIntensity={night ? 0.35 : 0} side={THREE.DoubleSide} roughness={0.7} />
        </mesh>
      ))}
    </>
  )
}

/** Thin white wind lines racing past outside the window; stronger in gusts. */
function Streaks() {
  const N = 6
  const refs = useRef<(THREE.Mesh | null)[]>([])
  const map = useMemo(() => streakTexture(), [])
  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    const w = gust(t)
    for (let i = 0; i < N; i++) {
      const m = refs.current[i]
      if (!m) return
      const sp = 3.5 + i * 0.9
      const x = 8 - ((t * sp * (0.4 + w) + i * 3.1) % 16)
      m.position.set(x, 1 + ((i * 0.41) % 1) * 2.4 + Math.sin(t + i) * 0.15, -4.7)
      ;(m.material as THREE.MeshBasicMaterial).opacity = 0.55 * Math.max(w - 0.25, 0)
    }
  })
  return (
    <>
      {Array.from({ length: N }, (_, i) => (
        <mesh key={i} ref={(el) => { refs.current[i] = el }} scale={[1.6 + (i % 3) * 0.5, 1, 1]}>
          <planeGeometry args={[1, 0.08]} />
          <meshBasicMaterial map={map} transparent opacity={0} depthWrite={false} toneMapped={false} />
        </mesh>
      ))}
    </>
  )
}

function Portal({ onOpen }: { onOpen: () => void }) {
  const [hot, setHot] = useState(false)
  return (
    <group position={[CX, CY, WALL_Z + 0.32]}>
      <mesh
        onClick={(e) => {
          e.stopPropagation()
          document.body.style.cursor = ''
          onOpen()
        }}
        onPointerOver={() => {
          setHot(true)
          document.body.style.cursor = 'pointer'
        }}
        onPointerOut={() => {
          setHot(false)
          document.body.style.cursor = ''
        }}
      >
        <planeGeometry args={[OW, OH]} />
        <meshBasicMaterial color="#ffffff" transparent opacity={hot ? 0.1 : 0} depthWrite={false} blending={THREE.AdditiveBlending} />
      </mesh>
    </group>
  )
}

export default function Window({ night, onOpen }: { night: boolean; onOpen: () => void }) {
  const lite = useLite()
  return (
    <group>
      <Portal onOpen={onOpen} />
      <Outside night={night} />
      {!lite && <Streaks />}
      <Wall night={night} />
      <Frame />
      <Rod night={night} />
      <Curtain x={OPEN.x0 - 0.1} side={-1} night={night} />
      <Curtain x={OPEN.x1 + 0.1} side={1} night={night} />
      <Leaves night={night} />
      {/* moonbeam (or sunbeam) coming through the glass onto the desk */}
      <spotLight
        position={[1.7, 2.4, -5.2]}
        angle={0.55}
        penumbra={1}
        intensity={night ? 70 : 30}
        distance={22}
        decay={1.4}
        color={night ? '#b9c6ff' : '#fff1c9'}
        castShadow={!lite}
        shadow-mapSize={[512, 512]}
        shadow-bias={-0.0004}
      />
    </group>
  )
}
