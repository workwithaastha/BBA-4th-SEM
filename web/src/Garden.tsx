import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { OrbitControls, PerformanceMonitor, Sparkles, Stars } from '@react-three/drei'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { sfx, startXmasTune } from './audio'
import { setLite, useLite } from './perf'
import { gust } from './Window'
import GardenExtras from './GardenExtras'
import GardenFill from './GardenFill'
import GardenChristmas, { XMAS } from './GardenChristmas'
import GardenBirthday from './GardenBirthday'
import { useSpecial } from './special'

/** Tiny seeded random so the garden always looks the same. */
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

const hand = (el: THREE.Object3D | null, on: boolean) => {
  document.body.style.cursor = on && el ? 'pointer' : ''
}

/* ---------------- sky, moon, stars ---------------- */
function skyTex() {
  const c = document.createElement('canvas')
  c.width = 8
  c.height = 256
  const g = c.getContext('2d')!
  const grad = g.createLinearGradient(0, 0, 0, 256)
  grad.addColorStop(0, '#03040a')
  grad.addColorStop(0.45, '#0a0f1f')
  grad.addColorStop(0.8, '#1a2236')
  grad.addColorStop(1, '#2a2f3d')
  g.fillStyle = grad
  g.fillRect(0, 0, 8, 256)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  return t
}

function glowTex() {
  const c = document.createElement('canvas')
  c.width = c.height = 128
  const g = c.getContext('2d')!
  const r = g.createRadialGradient(64, 64, 0, 64, 64, 64)
  r.addColorStop(0, 'rgba(255,248,220,0.95)')
  r.addColorStop(0.25, 'rgba(255,240,200,0.45)')
  r.addColorStop(1, 'rgba(255,240,200,0)')
  g.fillStyle = r
  g.fillRect(0, 0, 128, 128)
  return new THREE.CanvasTexture(c)
}

function Sky() {
  const t = useMemo(skyTex, [])
  return (
    <mesh>
      <sphereGeometry args={[70, 24, 24]} />
      <meshBasicMaterial map={t} side={THREE.BackSide} fog={false} />
    </mesh>
  )
}

function GardenMoon() {
  const g = useRef<THREE.Group>(null)
  const pulse = useRef(0)
  const glow = useMemo(glowTex, [])
  useFrame(({ clock }, dt) => {
    if (!g.current) return
    pulse.current = Math.max(0, pulse.current - dt * 0.8)
    const s = 1 + Math.sin(clock.elapsedTime * 0.6) * 0.015 + pulse.current * 0.12
    g.current.scale.setScalar(s)
  })
  return (
    <group ref={g} position={[8, 9.5, -26]}>
      <mesh
        onClick={() => {
          pulse.current = 1
          sfx.chime()
        }}
        onPointerOver={() => hand(g.current, true)}
        onPointerOut={() => hand(null, false)}
      >
        <sphereGeometry args={[3.2, 48, 48]} />
        <meshStandardMaterial color="#fff6dc" emissive="#fff0c2" emissiveIntensity={1.15} roughness={0.9} />
      </mesh>
      {[
        [-0.9, 0.8, 3.1, 0.55],
        [1.1, -0.6, 3.05, 0.7],
        [0.2, 1.6, 3.0, 0.38],
        [-1.4, -1.2, 3.0, 0.45],
        [1.7, 1.0, 2.9, 0.3],
      ].map(([x, y, z, r], i) => (
        <mesh key={i} position={[x, y, z - 0.1]} scale={[1, 1, 0.12]}>
          <sphereGeometry args={[r, 18, 18]} />
          <meshStandardMaterial color="#e8dcb5" emissive="#e0d2a0" emissiveIntensity={0.5} roughness={1} />
        </mesh>
      ))}
      {[10, 16, 26].map((s, i) => (
        <sprite key={i} scale={[s, s, 1]} position={[0, 0, -0.5]}>
          <spriteMaterial map={glow} transparent opacity={0.5 - i * 0.14} depthWrite={false} blending={THREE.AdditiveBlending} />
        </sprite>
      ))}
    </group>
  )
}

/* ---------------- ground, hills, fence, path, pond ---------------- */
function Ground() {
  const rand = useMemo(() => rng(7), [])
  const tufts = useMemo(() => {
    const m = new THREE.Matrix4()
    const q = new THREE.Quaternion()
    const out: THREE.Matrix4[] = []
    for (let i = 0; i < 360; i++) {
      const a = rand() * Math.PI * 2
      const r = Math.sqrt(rand()) * 16
      const s = 0.6 + rand() * 0.9
      m.compose(new THREE.Vector3(Math.cos(a) * r, 0.12 * s, Math.sin(a) * r - 2), q.setFromEuler(new THREE.Euler(0, rand() * 6, (rand() - 0.5) * 0.4)), new THREE.Vector3(s, s, s))
      out.push(m.clone())
    }
    return out
  }, [rand])
  const tuft = useRef<THREE.InstancedMesh>(null)
  useEffect(() => {
    if (!tuft.current) return
    tufts.forEach((m, i) => tuft.current!.setMatrixAt(i, m))
    tuft.current.instanceMatrix.needsUpdate = true
  }, [tufts])
  return (
    <group>
      <mesh rotation-x={-Math.PI / 2} receiveShadow>
        <circleGeometry args={[34, 64]} />
        <meshStandardMaterial color="#1c3a29" roughness={1} />
      </mesh>
      {[
        [-16, -1.6, -22, 9],
        [4, -2.4, -26, 12],
        [18, -1.4, -20, 8],
        [-4, -2.0, -30, 14],
      ].map(([x, y, z, s], i) => (
        <mesh key={i} position={[x, y, z]} scale={[1.7, 0.55, 1]}>
          <sphereGeometry args={[s, 24, 16]} />
          <meshStandardMaterial color={i % 2 ? '#14281d' : '#183223'} roughness={1} />
        </mesh>
      ))}
      <instancedMesh ref={tuft} args={[undefined, undefined, tufts.length]}>
        <coneGeometry args={[0.05, 0.3, 4]} />
        <meshStandardMaterial color="#2c5e3c" roughness={1} />
      </instancedMesh>
    </group>
  )
}

function Fence() {
  const posts = useMemo(() => Array.from({ length: 37 }, (_, i) => -9 + i * 0.5), [])
  return (
    <group position={[0, 0, -6.2]}>
      {posts.map((x) => (
        <mesh key={x} position={[x, 0.55, 0]} castShadow>
          <boxGeometry args={[0.14, 1.1, 0.06]} />
          <meshStandardMaterial color="#e9e5da" roughness={0.8} />
        </mesh>
      ))}
      {[0.35, 0.8].map((y) => (
        <mesh key={y} position={[0, y, -0.05]}>
          <boxGeometry args={[18.4, 0.09, 0.05]} />
          <meshStandardMaterial color="#d9d4c6" roughness={0.8} />
        </mesh>
      ))}
    </group>
  )
}

function Path() {
  const stones = useMemo(() => Array.from({ length: 9 }, (_, i) => ({ x: Math.sin(i * 0.55) * 0.9 - 0.2, z: 5.6 - i * 1.05, r: 0.34 + (i % 3) * 0.04 })), [])
  return (
    <group>
      {stones.map((s, i) => (
        <mesh key={i} position={[s.x, 0.03, s.z]} scale={[1, 0.18, 0.8]} receiveShadow castShadow>
          <cylinderGeometry args={[s.r, s.r, 0.3, 14]} />
          <meshStandardMaterial color="#8a8f99" roughness={0.9} />
        </mesh>
      ))}
    </group>
  )
}

function Pond() {
  const ring = useRef<THREE.Mesh>(null)
  const glow = useMemo(glowTex, [])
  useFrame(({ clock }) => {
    if (!ring.current) return
    const k = (clock.elapsedTime * 0.35) % 1
    ring.current.scale.setScalar(0.4 + k * 1.2)
    ;(ring.current.material as THREE.MeshBasicMaterial).opacity = (1 - k) * 0.5
  })
  return (
    <group position={[3.4, 0.02, 2.6]}>
      <mesh rotation-x={-Math.PI / 2} scale={[1.7, 1.1, 1]} receiveShadow>
        <circleGeometry args={[1.3, 40]} />
        <meshStandardMaterial color="#0e1d2b" roughness={0.08} metalness={0.4} emissive="#13283a" emissiveIntensity={0.7} />
      </mesh>
      <sprite position={[-0.2, 0.05, -0.1]} scale={[1.8, 0.9, 1]}>
        <spriteMaterial map={glow} transparent opacity={0.55} depthWrite={false} blending={THREE.AdditiveBlending} />
      </sprite>
      <mesh ref={ring} position={[0.5, 0.01, 0.2]} rotation-x={-Math.PI / 2}>
        <ringGeometry args={[0.45, 0.5, 40]} />
        <meshBasicMaterial color="#cfe8ff" transparent opacity={0.4} depthWrite={false} />
      </mesh>
      {[
        [0.7, 0.4, 0.22],
        [-0.8, -0.2, 0.18],
        [0.2, -0.55, 0.2],
        [-0.3, 0.45, 0.15],
        [1.1, -0.2, 0.14],
      ].map(([x, z, r], i) => (
        <mesh key={i} position={[x * 1, 0.02, z]} rotation-x={-Math.PI / 2}>
          <circleGeometry args={[r, 14, 0.3, 5.6]} />
          <meshStandardMaterial color="#2f7a47" roughness={0.8} side={THREE.DoubleSide} />
        </mesh>
      ))}
      <mesh position={[0.7, 0.05, 0.4]}>
        <sphereGeometry args={[0.08, 10, 8]} />
        <meshStandardMaterial color="#f7b6d4" emissive="#f7b6d4" emissiveIntensity={0.4} />
      </mesh>
    </group>
  )
}

/* ---------------- tree ---------------- */
function Tree() {
  const crown = useRef<THREE.Group>(null)
  const shake = useRef(0)
  const lights = useMemo(() => {
    const r = rng(11)
    return Array.from({ length: 34 }, () => {
      const a = r() * Math.PI * 2
      const rr = 1 + r() * 1.5
      return [Math.cos(a) * rr, 3.8 + r() * 2.4, Math.sin(a) * rr * 0.8] as [number, number, number]
    })
  }, [])
  useFrame(({ clock }, dt) => {
    if (!crown.current) return
    shake.current = Math.max(0, shake.current - dt * 1.2)
    const t = clock.elapsedTime
    const w = gust(t)
    crown.current.rotation.z = Math.sin(t * 0.9) * 0.012 * w + Math.sin(t * 22) * shake.current * 0.03
    crown.current.rotation.x = Math.cos(t * 0.7) * 0.008 * w
  })
  return (
    <group
      position={[-4.6, 0, -3.2]}
      onClick={() => {
        shake.current = 1
        sfx.boing()
      }}
      onPointerOver={() => hand(crown.current, true)}
      onPointerOut={() => hand(null, false)}
    >
      <mesh position={[0, 1.6, 0]} rotation-z={0.05} castShadow>
        <cylinderGeometry args={[0.32, 0.55, 3.4, 12]} />
        <meshStandardMaterial color="#4a3426" roughness={1} />
      </mesh>
      <mesh position={[0.7, 3.3, 0]} rotation-z={-0.9} castShadow>
        <cylinderGeometry args={[0.12, 0.2, 1.7, 8]} />
        <meshStandardMaterial color="#4a3426" roughness={1} />
      </mesh>
      <mesh position={[-0.7, 3.4, 0.1]} rotation-z={0.9} castShadow>
        <cylinderGeometry args={[0.1, 0.18, 1.6, 8]} />
        <meshStandardMaterial color="#4a3426" roughness={1} />
      </mesh>
      <group ref={crown} position={[0, 0, 0]}>
        {[
          [0, 4.9, 0, 1.9, '#2f6b43'],
          [-1.5, 4.3, 0.4, 1.4, '#3b8250'],
          [1.5, 4.4, -0.2, 1.5, '#2a5c3b'],
          [0.3, 6.1, 0.2, 1.4, '#3b8250'],
          [-0.8, 5.5, -0.9, 1.3, '#2f6b43'],
          [1.0, 5.6, 0.9, 1.2, '#347549'],
          [-1.9, 5.2, -0.3, 1.0, '#2a5c3b'],
        ].map(([x, y, z, r, c], i) => (
          <mesh key={i} position={[x as number, y as number, z as number]} castShadow>
            <icosahedronGeometry args={[r as number, 2]} />
            <meshStandardMaterial color={c as string} roughness={0.95} />
          </mesh>
        ))}
        {lights.map((p, i) => (
          <mesh key={i} position={p}>
            <sphereGeometry args={[0.05, 8, 6]} />
            <meshBasicMaterial color={i % 3 ? '#ffe9a8' : '#ffd1e0'} />
          </mesh>
        ))}
        <Sparkles count={25} scale={[4.5, 3.5, 3.5]} position={[0, 5, 0]} size={5} speed={0.35} color="#ffe9b0" />
      </group>
      {/* hanging lantern */}
      <group position={[1.8, 3.2, 0.3]}>
        <mesh position={[0, 0.45, 0]}>
          <cylinderGeometry args={[0.008, 0.008, 0.9, 4]} />
          <meshBasicMaterial color="#888" />
        </mesh>
        <mesh>
          <boxGeometry args={[0.22, 0.3, 0.22]} />
          <meshStandardMaterial color="#ffd27a" emissive="#ffb347" emissiveIntensity={2} />
        </mesh>
        <pointLight color="#ffbf66" intensity={6} distance={7} decay={2} />
      </group>
    </group>
  )
}

/* ---------------- flowers ---------------- */
const TULIP_COLORS = ['#e63946', '#ff7aa8', '#ffd23f', '#ff8a3d', '#f4f1ea', '#c77dff', '#ff5d8f']

type Bob = { bump: number }

function Tulip({ x, z, color, s, ph }: { x: number; z: number; color: string; s: number; ph: number }) {
  const g = useRef<THREE.Group>(null)
  const st = useRef<Bob>({ bump: 0 })
  useFrame(({ clock }, dt) => {
    if (!g.current) return
    st.current.bump = Math.max(0, st.current.bump - dt * 1.4)
    const t = clock.elapsedTime
    g.current.rotation.z = Math.sin(t * 1.3 + ph) * 0.07 * gust(t) + Math.sin(t * 18) * st.current.bump * 0.12
  })
  return (
    <group
      ref={g}
      position={[x, 0, z]}
      scale={s}
      onClick={(e) => {
        e.stopPropagation()
        st.current.bump = 1
        sfx.pop()
      }}
      onPointerOver={() => hand(g.current, true)}
      onPointerOut={() => hand(null, false)}
    >
      <mesh position={[0, 0.45, 0]}>
        <cylinderGeometry args={[0.022, 0.028, 0.9, 6]} />
        <meshStandardMaterial color="#3f8f4f" roughness={0.9} />
      </mesh>
      {[0, 1, 2].map((i) => {
        const a = (i / 3) * Math.PI * 2
        return (
          <mesh key={i} position={[Math.cos(a) * 0.05, 0.97, Math.sin(a) * 0.05]} rotation={[Math.sin(a) * 0.12, 0, -Math.cos(a) * 0.12]} scale={[0.55, 1.25, 0.5]}>
            <sphereGeometry args={[0.15, 10, 8]} />
            <meshStandardMaterial color={color} roughness={0.55} emissive={color} emissiveIntensity={0.08} />
          </mesh>
        )
      })}
      {[-1, 1].map((d) => (
        <mesh key={d} position={[d * 0.1, 0.28, 0]} rotation={[0, 0, -d * 0.45]} scale={[1, 1, 0.22]}>
          <coneGeometry args={[0.07, 0.62, 5]} />
          <meshStandardMaterial color="#357f44" roughness={0.9} />
        </mesh>
      ))}
    </group>
  )
}

function Sunflower({ x, z, h, ph }: { x: number; z: number; h: number; ph: number }) {
  const g = useRef<THREE.Group>(null)
  const head = useRef<THREE.Group>(null)
  const petals = useRef<THREE.InstancedMesh>(null)
  const st = useRef<Bob>({ bump: 0 })
  useEffect(() => {
    const m = petals.current
    if (!m) return
    const d = new THREE.Object3D()
    const col = new THREE.Color()
    for (let i = 0; i < 40; i++) {
      const layer = i < 22 ? 0 : 1
      const n = layer ? 18 : 22
      const k = layer ? i - 22 : i
      const a = (k / n) * Math.PI * 2 + layer * 0.14
      d.position.set(Math.cos(a) * (0.37 - layer * 0.03), Math.sin(a) * (0.37 - layer * 0.03), layer ? -0.01 : 0)
      d.rotation.set(0, 0, a - Math.PI / 2)
      d.scale.set(1, layer ? 0.9 : 1.1, 0.4)
      d.updateMatrix()
      m.setMatrixAt(i, d.matrix)
      m.setColorAt(i, col.set(layer ? '#ffb000' : '#ffc928'))
    }
    m.instanceMatrix.needsUpdate = true
    if (m.instanceColor) m.instanceColor.needsUpdate = true
  }, [])
  useFrame(({ clock }, dt) => {
    if (!g.current || !head.current) return
    st.current.bump = Math.max(0, st.current.bump - dt * 1.1)
    const t = clock.elapsedTime
    const w = gust(t)
    g.current.rotation.z = Math.sin(t * 0.8 + ph) * 0.03 * w + Math.sin(t * 16) * st.current.bump * 0.05
    head.current.rotation.x = -0.35 + Math.sin(t * 0.6 + ph) * 0.05 - st.current.bump * Math.sin(st.current.bump * 9) * 0.4
  })
  return (
    <group
      ref={g}
      position={[x, 0, z]}
      onClick={(e) => {
        e.stopPropagation()
        st.current.bump = 1
        sfx.sparkle()
      }}
      onPointerOver={() => hand(g.current, true)}
      onPointerOut={() => hand(null, false)}
    >
      <mesh position={[0, h / 2, 0]} castShadow>
        <cylinderGeometry args={[0.045, 0.06, h, 8]} />
        <meshStandardMaterial color="#3d8a47" roughness={0.9} />
      </mesh>
      {[0.3, 0.45].map((f, i) => (
        <mesh key={i} position={[(i ? 1 : -1) * 0.22, h * f, 0]} rotation={[0, 0, (i ? -1 : 1) * 0.8]} scale={[1, 1, 0.18]} castShadow>
          <sphereGeometry args={[0.26, 10, 8]} />
          <meshStandardMaterial color="#2f7a3c" roughness={0.9} />
        </mesh>
      ))}
      <group ref={head} position={[0, h, 0.08]} scale={1.7}>
        <mesh rotation-x={Math.PI / 2} castShadow>
          <cylinderGeometry args={[0.28, 0.3, 0.1, 24]} />
          <meshStandardMaterial color="#4a2c14" roughness={1} />
        </mesh>
        <mesh position={[0, 0, 0.055]} rotation-x={Math.PI / 2}>
          <cylinderGeometry args={[0.15, 0.17, 0.03, 20]} />
          <meshStandardMaterial color="#2a190b" roughness={1} />
        </mesh>
        <instancedMesh ref={petals} args={[undefined, undefined, 40]} castShadow>
          <coneGeometry args={[0.075, 0.34, 4]} />
          <meshStandardMaterial roughness={0.6} emissive="#ffb400" emissiveIntensity={0.15} />
        </instancedMesh>
      </group>
    </group>
  )
}

function Flowers() {
  const lite = useLite()
  const { tulips, suns } = useMemo(() => {
    const r = rng(23)
    const avoidPath = (x: number, z: number) => Math.abs(x - (Math.sin((5.6 - z) / 1.05 * 0.55) * 0.9 - 0.2)) < 0.8 && z > -0.4
    const avoidPond = (x: number, z: number) => Math.hypot((x - 3.4) / 2.2, (z - 2.6) / 1.5) < 1
    const tulips: { x: number; z: number; color: string; s: number; ph: number }[] = []
    let guard = 0
    while (tulips.length < (lite ? 36 : 55) && guard++ < 800) {
      const x = (r() - 0.5) * 13
      const z = 0.2 + r() * 5.4
      if (avoidPath(x, z) || avoidPond(x, z) || Math.hypot(x + 4.6, z + 3.2) < 1.5) continue
      tulips.push({ x, z, color: TULIP_COLORS[Math.floor(r() * TULIP_COLORS.length)], s: 0.8 + r() * 0.5, ph: r() * 6 })
    }
    const suns = Array.from({ length: lite ? 9 : 13 }, (_, i) => ({ x: -6.8 + i * 1.12 + (r() - 0.5) * 0.5, z: -2.6 - r() * 1.6, h: 2.6 + r() * 1.2, ph: r() * 6 }))
    return { tulips, suns }
  }, [lite])
  return (
    <group>
      {tulips.map((t, i) => (
        <Tulip key={i} {...t} />
      ))}
      {suns.map((s, i) => (
        <Sunflower key={i} {...s} />
      ))}
    </group>
  )
}

/* ---------------- life: butterflies, drifting petals ---------------- */
function Butterfly({ c, r, s, o, y }: { c: string; r: number; s: number; o: number; y: number }) {
  const g = useRef<THREE.Group>(null)
  const l = useRef<THREE.Mesh>(null)
  const rt = useRef<THREE.Mesh>(null)
  useFrame(({ clock }) => {
    if (!g.current || !l.current || !rt.current) return
    const t = clock.elapsedTime * s + o
    g.current.position.set(Math.sin(t) * r, y + Math.sin(t * 2.3) * 0.35, Math.cos(t * 0.8) * r * 0.55 + 2)
    g.current.rotation.y = -t + Math.PI / 2
    const f = Math.sin(clock.elapsedTime * 14 + o) * 0.9
    l.current.rotation.z = f
    rt.current.rotation.z = -f
  })
  return (
    <group ref={g}>
      <mesh ref={l} position={[-0.09, 0, 0]}>
        <circleGeometry args={[0.1, 8]} />
        <meshBasicMaterial color={c} side={THREE.DoubleSide} />
      </mesh>
      <mesh ref={rt} position={[0.09, 0, 0]}>
        <circleGeometry args={[0.1, 8]} />
        <meshBasicMaterial color={c} side={THREE.DoubleSide} />
      </mesh>
    </group>
  )
}

function Petals() {
  const ref = useRef<THREE.InstancedMesh>(null)
  const data = useMemo(() => {
    const r = rng(5)
    return Array.from({ length: 60 }, () => ({ x: -9 + r() * 6, y: r() * 7, z: -5 + r() * 6, sp: 0.2 + r() * 0.35, ph: r() * 6 }))
  }, [])
  const d = useMemo(() => new THREE.Object3D(), [])
  useFrame(({ clock }) => {
    if (!ref.current) return
    const t = clock.elapsedTime
    const w = gust(t)
    data.forEach((p, i) => {
      const y = ((p.y - t * p.sp) % 7 + 7) % 7
      d.position.set(p.x + Math.sin(t * 0.7 + p.ph) * 0.7 + t * 0.12 * w - Math.floor((t * 0.12 * w) / 8) * 8, y, p.z + Math.cos(t * 0.5 + p.ph) * 0.5)
      d.rotation.set(t * 1.2 + p.ph, t * 0.8, t * 0.6)
      d.scale.setScalar(1)
      d.updateMatrix()
      ref.current!.setMatrixAt(i, d.matrix)
    })
    ref.current.instanceMatrix.needsUpdate = true
  })
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, 60]}>
      <planeGeometry args={[0.1, 0.07]} />
      <meshBasicMaterial color="#ffd9e8" side={THREE.DoubleSide} transparent opacity={0.9} />
    </instancedMesh>
  )
}

/** Eases the camera in from far away, then hands over to the orbit controls. */
function Intro({ ready }: { ready: React.MutableRefObject<boolean> }) {
  const { camera } = useThree()
  useFrame(({ clock }) => {
    if (ready.current) return
    const k = Math.min(1, clock.elapsedTime / 2.6)
    const e = 1 - Math.pow(1 - k, 3)
    camera.position.set(0.8 * e, 1.9, 15 - 6.8 * e)
    camera.lookAt(0, 1.6, 0)
    if (k >= 1) ready.current = true
  })
  return null
}

function World() {
  const ready = useRef(false)
  const lite = useLite()
  const special = useSpecial()
  return (
    <>
      <color attach="background" args={['#05060c']} />
      <fog attach="fog" args={['#0d1424', 14, 46]} />
      <Sky />
      <Stars radius={60} depth={30} count={lite ? 700 : 1500} factor={4} fade speed={0.6} />
      <hemisphereLight args={['#7f8fc0', '#1c2b20', 0.75]} />
      <ambientLight intensity={0.22} />
      <directionalLight
        position={[-8, 11, -9]}
        intensity={2.1}
        color="#d6defa"
        castShadow={!lite}
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-14}
        shadow-camera-right={14}
        shadow-camera-top={14}
        shadow-camera-bottom={-14}
        shadow-camera-near={1}
        shadow-camera-far={50}
        shadow-bias={-0.0004}
      />
      <directionalLight position={[3, 5, 12]} intensity={0.9} color="#c9d4ff" />
      <GardenMoon />
      <Ground />
      <Fence />
      <Path />
      <Pond />
      <Tree />
      <Flowers />
      <Petals />
      <GardenExtras />
      <GardenFill />
      {XMAS && <GardenChristmas />}
      {special && <GardenBirthday />}
      <Butterfly c="#fff3b0" r={4} s={0.5} o={0} y={1.5} />
      <Butterfly c="#ffd1e8" r={3} s={0.7} o={2} y={1.2} />
      <Butterfly c="#ffffff" r={5} s={0.4} o={4} y={2.0} />
      <Butterfly c="#ffd36b" r={3.5} s={0.6} o={1} y={1.0} />
      <Sparkles count={lite ? 40 : 70} scale={[16, 4.5, 11]} position={[0, 1.8, 1]} size={7} speed={0.5} color="#e8ffa0" />
      <Intro ready={ready} />
      <OrbitControls
        target={[0, 1.6, 0]}
        enablePan={false}
        enableDamping
        minDistance={4.5}
        maxDistance={13}
        minPolarAngle={0.95}
        maxPolarAngle={1.62}
        minAzimuthAngle={-1.0}
        maxAzimuthAngle={1.0}
        makeDefault
      />
    </>
  )
}

export default function Garden({ onBack }: { onBack: () => void }) {
  const lite = useLite()
  const special = useSpecial()
  // the music box plays once when the garden opens on the special day
  useEffect(() => {
    if (!special) return undefined
    const id = setTimeout(() => sfx.birthday(), 1600)
    return () => clearTimeout(id)
  }, [special])
  // Christmas carols while the garden is dressed for Christmas; the speaker button mutes them like every other sound
  useEffect(() => {
    if (!XMAS) return undefined
    return startXmasTune()
  }, [])
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onBack()
    window.addEventListener('keydown', k)
    return () => {
      window.removeEventListener('keydown', k)
      document.body.style.cursor = ''
    }
  }, [onBack])
  return (
    <main className="garden">
      <Canvas shadows={!lite} camera={{ fov: 50, position: [0, 1.9, 15], near: 0.1, far: 120 }} dpr={lite ? 1 : [1, 1.5]}>
        <PerformanceMonitor onFallback={() => setLite(true)} flipflops={2} />
        <World />
      </Canvas>
      <div className="garden-ui">
        <button className="back" onClick={onBack}>
          ← Back to the room
        </button>
        <div className="garden-title">
          <b>{special ? 'Happy Birthday Astha!' : "Astha's Moonlit Garden"}</b>
          <small>{special ? 'Make a wish: tap the cake to blow the candles, and tap the gifts · drag to look around' : XMAS ? 'Merry Christmas! Drag to look around · tap the gifts, the flowers, the tree and the moon' : 'Drag to look around · tap the flowers, the tree and the moon'}</small>
        </div>
      </div>
    </main>
  )
}
