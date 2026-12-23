import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useLite } from './perf'

/** Extra life and decoration for the moonlit garden: fireflies, lamp posts, a rose arch, a bench, glowing mushrooms,
 *  hedges with blossoms, fairy lights on the fence, pond rocks and the odd shooting star. All positions avoid the path,
 *  the pond, the tree and the flower beds in Garden.tsx. */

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

function glow() {
  const c = document.createElement('canvas')
  c.width = c.height = 64
  const g = c.getContext('2d')!
  const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32)
  grad.addColorStop(0, 'rgba(255,255,255,1)')
  grad.addColorStop(0.25, 'rgba(255,255,255,0.6)')
  grad.addColorStop(1, 'rgba(255,255,255,0)')
  g.fillStyle = grad
  g.fillRect(0, 0, 64, 64)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  return t
}

/* ---------- fireflies: small warm lights that drift and blink ---------- */
function Fireflies() {
  const lite = useLite()
  const tex = useMemo(glow, [])
  const flies = useMemo(() => {
    const r = rng(41)
    return Array.from({ length: lite ? 22 : 44 }, () => ({
      x: (r() - 0.5) * 15,
      y: 0.4 + r() * 2.6,
      z: -4 + r() * 9,
      sp: 0.2 + r() * 0.4,
      ph: r() * 20,
      amp: 0.4 + r() * 0.9,
    }))
  }, [lite])
  const refs = useRef<(THREE.Sprite | null)[]>([])
  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    flies.forEach((f, i) => {
      const s = refs.current[i]
      if (!s) return
      const k = t * f.sp + f.ph
      s.position.set(f.x + Math.sin(k) * f.amp + Math.sin(k * 2.3) * 0.2, f.y + Math.sin(k * 1.7) * 0.35, f.z + Math.cos(k * 0.8) * f.amp)
      const blink = Math.max(0, Math.sin(t * (1.2 + f.sp) + f.ph * 3))
      const m = s.material as THREE.SpriteMaterial
      m.opacity = 0.15 + blink * 0.85
      s.scale.setScalar(0.18 + blink * 0.14)
    })
  })
  return (
    <group>
      {flies.map((_, i) => (
        <sprite key={i} ref={(el) => { refs.current[i] = el }}>
          <spriteMaterial map={tex} color="#d8ff7a" transparent depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
        </sprite>
      ))}
    </group>
  )
}

/* ---------- lamp posts along the path ---------- */
export function LampPost({ x, z, light = false }: { x: number; z: number; light?: boolean }) {
  const tex = useMemo(glow, [])
  const halo = useRef<THREE.Sprite>(null)
  useFrame(({ clock }) => {
    if (!halo.current) return
    const t = clock.elapsedTime + x * 3
    halo.current.scale.setScalar(1.5 + Math.sin(t * 2.1) * 0.07 + Math.sin(t * 7.3) * 0.03)
  })
  return (
    <group position={[x, 0, z]}>
      <mesh position={[0, 0.06, 0]}>
        <cylinderGeometry args={[0.16, 0.2, 0.12, 12]} />
        <meshStandardMaterial color="#23272e" roughness={0.5} metalness={0.6} />
      </mesh>
      <mesh position={[0, 0.85, 0]} castShadow>
        <cylinderGeometry args={[0.035, 0.05, 1.5, 8]} />
        <meshStandardMaterial color="#23272e" roughness={0.5} metalness={0.6} />
      </mesh>
      <mesh position={[0, 1.72, 0]}>
        <boxGeometry args={[0.26, 0.34, 0.26]} />
        <meshStandardMaterial color="#ffd89a" emissive="#ffb347" emissiveIntensity={2.2} />
      </mesh>
      <mesh position={[0, 1.95, 0]}>
        <coneGeometry args={[0.24, 0.16, 4]} />
        <meshStandardMaterial color="#23272e" roughness={0.5} metalness={0.6} />
      </mesh>
      <sprite ref={halo} position={[0, 1.72, 0]} scale={[1.5, 1.5, 1]}>
        <spriteMaterial map={tex} color="#ffbf66" transparent opacity={0.8} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
      </sprite>
      {light && <pointLight position={[0, 1.7, 0]} color="#ffbf66" intensity={5} distance={6} decay={2} />}
      {/* warm pool on the grass */}
      <mesh position={[0, 0.03, 0]} rotation-x={-Math.PI / 2}>
        <circleGeometry args={[1.3, 28]} />
        <meshBasicMaterial map={tex} color="#ffbf66" transparent opacity={0.28} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
      </mesh>
    </group>
  )
}

/* ---------- rose arch over the path ---------- */
function RoseArch({ x, z }: { x: number; z: number }) {
  const bits = useMemo(() => {
    const r = rng(5)
    const out: { p: [number, number, number]; c: string; s: number; leaf: boolean }[] = []
    for (let i = 0; i <= 26; i++) {
      const a = (i / 26) * Math.PI
      const cx = Math.cos(a) * 0.9
      const cy = 1.7 + Math.sin(a) * 0.55
      for (let k = 0; k < 2; k++) {
        out.push({ p: [cx + (r() - 0.5) * 0.14, cy + (r() - 0.5) * 0.14, (r() - 0.5) * 0.16], c: r() > 0.45 ? '#ff6f91' : '#ff9ec2', s: 0.05 + r() * 0.05, leaf: false })
        out.push({ p: [cx + (r() - 0.5) * 0.18, cy + (r() - 0.5) * 0.18, (r() - 0.5) * 0.18], c: '#2f7a47', s: 0.06 + r() * 0.04, leaf: true })
      }
    }
    for (const sx of [-0.9, 0.9])
      for (let j = 0; j < 9; j++) {
        out.push({ p: [sx + (r() - 0.5) * 0.14, 0.2 + j * 0.17, (r() - 0.5) * 0.14], c: r() > 0.5 ? '#ff6f91' : '#ff9ec2', s: 0.05 + r() * 0.04, leaf: false })
        out.push({ p: [sx + (r() - 0.5) * 0.16, 0.25 + j * 0.17, (r() - 0.5) * 0.16], c: '#2f7a47', s: 0.06, leaf: true })
      }
    return out
  }, [])
  return (
    <group position={[x, 0, z]}>
      {[-0.9, 0.9].map((sx) => (
        <mesh key={sx} position={[sx, 0.9, 0]} castShadow>
          <cylinderGeometry args={[0.04, 0.04, 1.8, 8]} />
          <meshStandardMaterial color="#e9e5da" roughness={0.8} />
        </mesh>
      ))}
      <mesh position={[0, 1.7, 0]} rotation-z={0}>
        <torusGeometry args={[0.9, 0.035, 8, 28, Math.PI]} />
        <meshStandardMaterial color="#e9e5da" roughness={0.8} />
      </mesh>
      {bits.map((b, i) => (
        <mesh key={i} position={b.p}>
          <icosahedronGeometry args={[b.s, 0]} />
          <meshStandardMaterial color={b.c} roughness={0.7} emissive={b.leaf ? '#000000' : b.c} emissiveIntensity={b.leaf ? 0 : 0.18} />
        </mesh>
      ))}
    </group>
  )
}

/* ---------- wooden bench ---------- */
function Bench({ x, z, ry = 0 }: { x: number; z: number; ry?: number }) {
  const wood = '#6b4a33'
  return (
    <group position={[x, 0, z]} rotation-y={ry}>
      {[0, 0.13, 0.26].map((dz) => (
        <mesh key={dz} position={[0, 0.5, dz - 0.13]} castShadow receiveShadow>
          <boxGeometry args={[1.4, 0.05, 0.11]} />
          <meshStandardMaterial color={wood} roughness={0.9} />
        </mesh>
      ))}
      {[0.55, 0.78].map((y) => (
        <mesh key={y} position={[0, y, -0.3]} rotation-x={-0.12} castShadow>
          <boxGeometry args={[1.4, 0.1, 0.04]} />
          <meshStandardMaterial color={wood} roughness={0.9} />
        </mesh>
      ))}
      {[-0.62, 0.62].map((lx) => (
        <group key={lx}>
          <mesh position={[lx, 0.25, 0]} castShadow>
            <boxGeometry args={[0.06, 0.5, 0.5]} />
            <meshStandardMaterial color="#2a2f38" roughness={0.6} metalness={0.5} />
          </mesh>
          <mesh position={[lx, 0.65, -0.3]} castShadow>
            <boxGeometry args={[0.06, 0.6, 0.05]} />
            <meshStandardMaterial color="#2a2f38" roughness={0.6} metalness={0.5} />
          </mesh>
        </group>
      ))}
    </group>
  )
}

/* ---------- glowing mushrooms ---------- */
export function Mushrooms({ x, z }: { x: number; z: number }) {
  const tex = useMemo(glow, [])
  const items = useMemo(() => {
    const r = rng(77)
    return Array.from({ length: 7 }, (_, i) => ({ dx: (r() - 0.5) * 1.1, dz: (r() - 0.5) * 0.8, s: 0.6 + r() * 0.7, c: i % 2 ? '#7ad9ff' : '#ff8fd0' }))
  }, [])
  return (
    <group position={[x, 0, z]}>
      {items.map((m, i) => (
        <group key={i} position={[m.dx, 0, m.dz]} scale={m.s}>
          <mesh position={[0, 0.1, 0]}>
            <cylinderGeometry args={[0.03, 0.04, 0.2, 8]} />
            <meshStandardMaterial color="#efe9db" roughness={0.9} />
          </mesh>
          <mesh position={[0, 0.22, 0]} scale={[1, 0.65, 1]}>
            <sphereGeometry args={[0.12, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2]} />
            <meshStandardMaterial color={m.c} emissive={m.c} emissiveIntensity={1.4} roughness={0.5} />
          </mesh>
          <sprite position={[0, 0.25, 0]} scale={[0.55, 0.55, 1]}>
            <spriteMaterial map={tex} color={m.c} transparent opacity={0.55} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
          </sprite>
        </group>
      ))}
    </group>
  )
}

/* ---------- hedges with tiny blossoms along both sides ---------- */
function Hedges() {
  const lite = useLite()
  const data = useMemo(() => {
    const r = rng(9)
    const blobs: { p: [number, number, number]; s: number }[] = []
    const dots: { p: [number, number, number]; c: string }[] = []
    for (const side of [-1, 1]) {
      for (let i = 0; i < 8; i++) {
        const x = side * (7.6 + r() * 0.6)
        const z = 5.6 - i * 1.15
        const s = 0.55 + r() * 0.3
        blobs.push({ p: [x, s * 0.7, z], s })
        for (let k = 0; k < (lite ? 3 : 6); k++) {
          const a = r() * Math.PI * 2
          const b = r() * Math.PI * 0.5
          dots.push({ p: [x + Math.cos(a) * Math.cos(b) * s, s * 0.7 + Math.sin(b) * s, z + Math.sin(a) * Math.cos(b) * s], c: ['#ffd6e8', '#fff3b0', '#d9c2ff'][k % 3] })
        }
      }
    }
    return { blobs, dots }
  }, [lite])
  return (
    <group>
      {data.blobs.map((b, i) => (
        <mesh key={i} position={b.p} castShadow>
          <icosahedronGeometry args={[b.s, 1]} />
          <meshStandardMaterial color={i % 2 ? '#1f4a30' : '#255a3a'} roughness={1} />
        </mesh>
      ))}
      {data.dots.map((d, i) => (
        <mesh key={i} position={d.p}>
          <sphereGeometry args={[0.04, 6, 5]} />
          <meshBasicMaterial color={d.c} />
        </mesh>
      ))}
    </group>
  )
}

/* ---------- fairy lights draped along the fence ---------- */
function FairyLights() {
  const bulbs = useMemo(() => {
    const out: { p: [number, number, number]; c: string }[] = []
    const colors = ['#ffe9a8', '#ffb3d1', '#b8e0ff', '#c9ffb0']
    for (let seg = 0; seg < 6; seg++) {
      const x0 = -8.6 + seg * 2.86
      for (let i = 0; i <= 9; i++) {
        const u = i / 9
        out.push({ p: [x0 + u * 2.86, 1.25 - Math.sin(u * Math.PI) * 0.32, -6.05], c: colors[(seg + i) % colors.length] })
      }
    }
    return out
  }, [])
  const refs = useRef<(THREE.Mesh | null)[]>([])
  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    refs.current.forEach((m, i) => {
      if (!m) return
      m.scale.setScalar(0.85 + Math.sin(t * 2 + i * 0.9) * 0.25)
    })
  })
  return (
    <group>
      {bulbs.map((b, i) => (
        <mesh key={i} position={b.p} ref={(el) => { refs.current[i] = el }}>
          <sphereGeometry args={[0.05, 8, 6]} />
          <meshBasicMaterial color={b.c} toneMapped={false} />
        </mesh>
      ))}
    </group>
  )
}

/* ---------- rocks and glowing lotus round the pond ---------- */
function PondDetails() {
  const tex = useMemo(glow, [])
  const rocks = useMemo(() => {
    const r = rng(31)
    return Array.from({ length: 13 }, (_, i) => {
      const a = (i / 13) * Math.PI * 2
      return { x: 3.4 + Math.cos(a) * 2.3 * (0.95 + r() * 0.12), z: 2.6 + Math.sin(a) * 1.55 * (0.95 + r() * 0.12), s: 0.1 + r() * 0.14 }
    })
  }, [])
  return (
    <group>
      {rocks.map((k, i) => (
        <mesh key={i} position={[k.x, k.s * 0.5, k.z]} scale={[1.2, 0.8, 1]} castShadow>
          <dodecahedronGeometry args={[k.s, 0]} />
          <meshStandardMaterial color="#6d737e" roughness={1} />
        </mesh>
      ))}
      {[
        [3.0, 2.9],
        [4.0, 2.3],
      ].map(([x, z], i) => (
        <group key={i} position={[x, 0.06, z]}>
          {Array.from({ length: 8 }, (_, k) => (
            <mesh key={k} position={[Math.cos((k / 8) * Math.PI * 2) * 0.1, 0.04, Math.sin((k / 8) * Math.PI * 2) * 0.1]} rotation={[0.9, -(k / 8) * Math.PI * 2, 0]}>
              <coneGeometry args={[0.05, 0.16, 5]} />
              <meshStandardMaterial color="#ffc2e0" emissive="#ff8fc8" emissiveIntensity={0.8} />
            </mesh>
          ))}
          <sprite position={[0, 0.12, 0]} scale={[0.8, 0.8, 1]}>
            <spriteMaterial map={tex} color="#ffa6d6" transparent opacity={0.5} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
          </sprite>
        </group>
      ))}
    </group>
  )
}

/* ---------- an occasional shooting star ---------- */
function ShootingStar() {
  const m = useRef<THREE.Mesh>(null)
  const state = useRef({ next: 5, t0: -9, x: 0, y: 0, dx: 0, dy: 0 })
  useFrame(({ clock }) => {
    const s = state.current
    const t = clock.elapsedTime
    if (!m.current) return
    if (t > s.next) {
      s.t0 = t
      s.next = t + 9 + Math.random() * 12
      s.x = -14 + Math.random() * 14
      s.y = 10 + Math.random() * 5
      s.dx = 20 + Math.random() * 8
      s.dy = -7 - Math.random() * 3
    }
    const k = (t - s.t0) / 0.9
    m.current.visible = k >= 0 && k <= 1
    if (m.current.visible) {
      m.current.position.set(s.x + s.dx * k, s.y + s.dy * k, -32)
      m.current.rotation.z = Math.atan2(s.dy, s.dx)
      ;(m.current.material as THREE.MeshBasicMaterial).opacity = Math.sin(k * Math.PI)
    }
  })
  return (
    <mesh ref={m} visible={false}>
      <planeGeometry args={[3.2, 0.06]} />
      <meshBasicMaterial color="#e8f1ff" transparent opacity={0} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
    </mesh>
  )
}

export default function GardenExtras() {
  const lite = useLite()
  return (
    <>
      <Hedges />
      <FairyLights />
      <PondDetails />
      <RoseArch x={0.62} z={1.4} />
      <LampPost x={-1.6} z={2.3} light={!lite} />
      <LampPost x={1.2} z={-0.6} />
      <LampPost x={-1.9} z={-1.4} light={!lite} />
      <Bench x={2.3} z={-1.3} ry={0.1} />
      <Mushrooms x={-3.1} z={-1.6} />
      <Mushrooms x={6.2} z={0.4} />
      <Fireflies />
      <ShootingStar />
    </>
  )
}
