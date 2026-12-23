import { Html } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import type { ReactNode } from 'react'
import type { Group, Mesh } from 'three'
import { popCurve } from './anim'
import type { V3 } from './anim'
import { burst } from './Extras'

function Ball({ p, r, c, s = [1, 1, 1], glossy = false }: { p: V3; r: number; c: string; s?: V3; glossy?: boolean }) {
  return (
    <mesh position={p} scale={s} castShadow>
      <sphereGeometry args={[r, 24, 24]} />
      {glossy ? (
        <meshStandardMaterial color={c} roughness={0.25} />
      ) : (
        <meshPhysicalMaterial color={c} roughness={0.85} sheen={1} sheenRoughness={0.6} sheenColor="#ffffff" />
      )}
    </mesh>
  )
}

function Eyes({ y, z, x = 0.1, r = 0.04, off = 0 }: { y: number; z: number; x?: number; r?: number; off?: number }) {
  const g = useRef<Group>(null)
  useFrame(({ clock }) => {
    if (!g.current) return
    const blink = (clock.elapsedTime + off) % 3.6 > 3.45 ? 0.1 : 1
    g.current.scale.y += (blink - g.current.scale.y) * 0.5
  })
  return (
    <group ref={g} position={[0, y, z]}>
      <Ball glossy p={[-x, 0, 0]} r={r} c="#22223b" />
      <Ball glossy p={[x, 0, 0]} r={r} c="#22223b" />
      <Ball glossy p={[-x + r * 0.35, r * 0.4, r * 0.6]} r={r * 0.35} c="#ffffff" />
      <Ball glossy p={[x + r * 0.35, r * 0.4, r * 0.6]} r={r * 0.35} c="#ffffff" />
    </group>
  )
}

/** Arm pivoting at the shoulder. mode: rest | wave | flap */
function Arm({ p, side, c, r = 0.08, len = 1.7, mode = 'rest', off = 0 }: { p: V3; side: 1 | -1; c: string; r?: number; len?: number; mode?: 'rest' | 'wave' | 'flap'; off?: number }) {
  const g = useRef<Group>(null)
  useFrame(({ clock }) => {
    if (!g.current) return
    const t = clock.elapsedTime
    let a = 0.28 + Math.sin(t * 2 + off) * 0.05
    if (mode === 'wave' && (t + off) % 7 < 2.2) a = 2.3 + Math.sin(t * 9) * 0.35
    if (mode === 'flap') a = 0.35 + (Math.sin(t * 7 + off) * 0.5 + 0.5) * 0.7
    g.current.rotation.z = side * a
  })
  return (
    <group ref={g} position={p}>
      <Ball p={[0, -r * len * 0.9, 0]} r={r} c={c} s={[0.7, len, 0.7]} />
    </group>
  )
}

/** Floating name tag (DOM label, no font download). Fades in after the pet pops in. */
function NameTag({ name, y, delay, emoji = '♥' }: { name: string; y: number; delay: number; emoji?: string }) {
  return (
    <Html position={[0, y, 0]} center zIndexRange={[5, 0]} style={{ pointerEvents: 'none' }}>
      <div className="pet-tag" style={{ ['--d' as string]: `${delay}s` }}>
        <span>{emoji}</span> {name}
      </div>
    </Html>
  )
}

/** Pop-in, hop, wobble; tap for a spin-jump and confetti. */
function Hop({ children, position, speed = 2, delay = 0, height = 0.12, intro = 1.2, name, tagY = 1.1, emoji }: { children: ReactNode; position: V3; speed?: number; delay?: number; height?: number; intro?: number; name: string; tagY?: number; emoji?: string }) {
  const g = useRef<Group>(null)
  const jump = useRef(0)
  useFrame(({ clock }) => {
    if (!g.current) return
    const T = clock.elapsedTime
    g.current.scale.setScalar(Math.max(popCurve(T, intro), 0.0001))
    const t = T * speed + delay
    jump.current *= 0.95
    g.current.position.y = position[1] + Math.abs(Math.sin(t)) * height + Math.sin(jump.current * 3) * jump.current * 0.9
    g.current.rotation.z = Math.sin(t) * 0.06
    g.current.rotation.y = jump.current * 6
  })
  return (
    <group
      ref={g}
      position={position}
      scale={0.0001}
      onClick={(e) => {
        e.stopPropagation()
        jump.current = 1
        burst([position[0], position[1] + 0.9, position[2]])
      }}
      onPointerOver={() => { document.body.style.cursor = 'pointer' }}
      onPointerOut={() => { document.body.style.cursor = '' }}
    >
      {children}
      <NameTag name={name} y={tagY} delay={intro + 0.6} emoji={emoji} />
    </group>
  )
}

function Bunny() {
  return (
    <Hop position={[-2.4, 0.07, 0.8]} speed={2.5} delay={0} intro={1.2} name="Mochi" tagY={1.25} emoji="🐰">
      <Ball p={[0, 0.22, 0]} r={0.22} c="#ffffff" s={[1, 0.95, 1]} />
      <Ball p={[0, 0.58, 0.02]} r={0.18} c="#ffffff" />
      <Ball p={[-0.08, 0.88, 0]} r={0.06} c="#ffffff" s={[0.7, 3, 0.5]} />
      <Ball p={[0.08, 0.88, 0]} r={0.06} c="#ffffff" s={[0.7, 3, 0.5]} />
      <Ball p={[-0.08, 0.88, 0.03]} r={0.035} c="#ffb3c6" s={[0.6, 2.8, 0.4]} />
      <Ball p={[0.08, 0.88, 0.03]} r={0.035} c="#ffb3c6" s={[0.6, 2.8, 0.4]} />
      <Eyes y={0.6} z={0.16} />
      <Ball glossy p={[0, 0.54, 0.18]} r={0.03} c="#ff7aa2" />
      <Ball p={[-0.1, 0.52, 0.15]} r={0.04} c="#ffb3c6" s={[1.4, 0.8, 0.5]} />
      <Ball p={[0.1, 0.52, 0.15]} r={0.04} c="#ffb3c6" s={[1.4, 0.8, 0.5]} />
      <Ball p={[0, 0.2, -0.22]} r={0.07} c="#ffe5ec" />
      <Arm p={[-0.2, 0.32, 0.1]} side={-1} c="#ffffff" r={0.055} len={1.8} />
      <Arm p={[0.2, 0.32, 0.1]} side={1} c="#ffffff" r={0.055} len={1.8} mode="wave" />
    </Hop>
  )
}

function Teddy() {
  const brown = '#c68b59'
  return (
    <Hop position={[-1.2, 0.07, 1.0]} speed={1.6} delay={1} height={0.06} intro={1.5} name="Honey" tagY={1.1} emoji="🧸">
      <Ball p={[0, 0.25, 0]} r={0.25} c={brown} s={[1, 1.05, 0.9]} />
      <Ball p={[0, 0.25, 0.18]} r={0.14} c="#f1d3b3" s={[1, 1.1, 0.5]} />
      <Ball p={[0, 0.66, 0]} r={0.21} c={brown} />
      <Ball p={[-0.17, 0.82, 0]} r={0.08} c={brown} />
      <Ball p={[0.17, 0.82, 0]} r={0.08} c={brown} />
      <Ball p={[-0.17, 0.82, 0.03]} r={0.04} c="#f1d3b3" />
      <Ball p={[0.17, 0.82, 0.03]} r={0.04} c="#f1d3b3" />
      <Ball p={[0, 0.6, 0.17]} r={0.09} c="#f1d3b3" s={[1.2, 0.9, 0.7]} />
      <Eyes y={0.7} z={0.18} x={0.08} off={1} />
      <Ball glossy p={[0, 0.63, 0.25]} r={0.03} c="#3d2b1f" />
      <Arm p={[-0.25, 0.4, 0.05]} side={-1} c={brown} r={0.09} len={1.6} />
      <Arm p={[0.25, 0.4, 0.05]} side={1} c={brown} r={0.09} len={1.6} mode="wave" off={2} />
      <Ball p={[-0.14, 0.03, 0.1]} r={0.1} c={brown} />
      <Ball p={[0.14, 0.03, 0.1]} r={0.1} c={brown} />
      <mesh position={[0, 0.46, 0.14]} rotation={[0, 0, Math.PI / 2]} castShadow>
        <coneGeometry args={[0.06, 0.1, 3]} />
        <meshStandardMaterial color="#ff4d6d" roughness={0.4} />
      </mesh>
    </Hop>
  )
}

function Penguin() {
  return (
    <Hop position={[0.3, 0.07, 1.15]} speed={2} delay={2} height={0.08} intro={1.8} name="Pebble" tagY={1.0} emoji="🐧">
      <Ball p={[0, 0.28, 0]} r={0.28} c="#2b2d42" s={[1, 1.15, 0.9]} />
      <Ball p={[0, 0.25, 0.1]} r={0.2} c="#ffffff" s={[1, 1.1, 0.7]} />
      <Ball p={[0, 0.66, 0]} r={0.18} c="#2b2d42" />
      <Ball p={[0, 0.64, 0.1]} r={0.12} c="#ffffff" s={[1.1, 0.9, 0.6]} />
      <Eyes y={0.7} z={0.15} x={0.07} off={2} />
      <mesh position={[0, 0.65, 0.2]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <coneGeometry args={[0.04, 0.1, 8]} />
        <meshStandardMaterial color="#ff9f1c" roughness={0.4} />
      </mesh>
      <Arm p={[-0.26, 0.44, 0]} side={-1} c="#2b2d42" r={0.07} len={2} mode="flap" />
      <Arm p={[0.26, 0.44, 0]} side={1} c="#2b2d42" r={0.07} len={2} mode="flap" off={1} />
      <Ball p={[-0.1, 0.02, 0.12]} r={0.07} c="#ff9f1c" s={[1.3, 0.5, 1.5]} />
      <Ball p={[0.1, 0.02, 0.12]} r={0.07} c="#ff9f1c" s={[1.3, 0.5, 1.5]} />
    </Hop>
  )
}

function Dino() {
  const green = '#6ee7b7'
  const tail = useRef<Group>(null)
  const head = useRef<Group>(null)
  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    if (tail.current) tail.current.rotation.y = Math.sin(t * 4) * 0.4
    if (head.current) head.current.rotation.x = (t % 5 < 0.7 ? -0.35 : 0) + Math.sin(t * 2) * 0.05
  })
  return (
    <Hop position={[1.3, 0.07, 1.1]} speed={2.2} delay={3} height={0.1} intro={2.1} name="Rexy" tagY={1.3} emoji="🦖">
      <Ball p={[0, 0.28, 0]} r={0.28} c={green} s={[1, 0.95, 1.2]} />
      <Ball p={[0, 0.2, 0.1]} r={0.2} c="#d8f9e8" s={[0.9, 0.9, 1]} />
      <group ref={head} position={[0, 0.5, 0.2]}>
        <Ball p={[0, 0.15, 0]} r={0.22} c={green} />
        <Ball p={[0, 0.1, 0.18]} r={0.12} c={green} s={[1.1, 0.8, 1]} />
        <Eyes y={0.22} z={0.18} x={0.1} r={0.045} off={3} />
        <Ball p={[-0.14, 0.05, 0.25]} r={0.035} c="#ffb3c6" s={[1.4, 0.8, 0.5]} />
        <Ball p={[0.14, 0.05, 0.25]} r={0.035} c="#ffb3c6" s={[1.4, 0.8, 0.5]} />
        <mesh position={[0, 0.38, 0]} castShadow>
          <coneGeometry args={[0.06, 0.14, 4]} />
          <meshStandardMaterial color="#ff9f6b" roughness={0.5} />
        </mesh>
      </group>
      {[0.1, 0, -0.1].map((z, i) => (
        <mesh key={i} position={[0, 0.58 - i * 0.05, z - 0.05]} castShadow>
          <coneGeometry args={[0.06, 0.14, 4]} />
          <meshStandardMaterial color="#ff9f6b" roughness={0.5} />
        </mesh>
      ))}
      <group ref={tail} position={[0, 0.2, -0.3]}>
        <mesh position={[0, 0, -0.2]} rotation={[-Math.PI / 2, 0, 0]} castShadow>
          <coneGeometry args={[0.15, 0.5, 12]} />
          <meshPhysicalMaterial color={green} roughness={0.8} sheen={1} sheenColor="#ffffff" />
        </mesh>
      </group>
      <Arm p={[-0.22, 0.32, 0.22]} side={-1} c={green} r={0.05} len={1.3} />
      <Arm p={[0.22, 0.32, 0.22]} side={1} c={green} r={0.05} len={1.3} />
      <Ball p={[-0.14, 0.03, 0.05]} r={0.09} c={green} s={[1, 0.6, 1.4]} />
      <Ball p={[0.14, 0.03, 0.05]} r={0.09} c={green} s={[1, 0.6, 1.4]} />
    </Hop>
  )
}

/** Sleeping cat that breathes, with dream bubbles. */
function Cat() {
  const body = useRef<Group>(null)
  const bubbles = useRef<(Mesh | null)[]>([])
  const fur = '#f4b183'
  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    if (body.current) {
      body.current.scale.set(1, 1 + Math.sin(t * 1.6) * 0.045, 1 + Math.sin(t * 1.6) * 0.02)
    }
    bubbles.current.forEach((m, i) => {
      if (!m) return
      const p = (t * 0.2 + i / 3) % 1
      m.position.set(0.1 + p * 0.25 + Math.sin(p * 8) * 0.04, 0.75 + p * 0.8, 0.4)
      m.scale.setScalar(0.05 + p * 0.15)
      ;(m.material as { opacity: number }).opacity = 0.7 * (1 - p)
    })
  })
  return (
    <Hop position={[2.55, 0.07, 1.0]} speed={0.001} delay={0} height={0} intro={2.4} name="Biscuit" tagY={0.62} emoji="🐱">
      <group ref={body}>
        <Ball p={[0, 0.2, 0]} r={0.32} c={fur} s={[1.3, 0.75, 1]} />
        <Ball p={[0, 0.22, 0.38]} r={0.19} c={fur} />
        <Ball p={[-0.11, 0.42, 0.38]} r={0.06} c={fur} s={[0.8, 1.2, 0.5]} />
        <Ball p={[0.11, 0.42, 0.38]} r={0.06} c={fur} s={[0.8, 1.2, 0.5]} />
        <Ball p={[0, 0.2, 0.55]} r={0.1} c="#fff1e6" s={[1.2, 0.8, 0.8]} />
        <Ball glossy p={[0, 0.24, 0.62]} r={0.025} c="#ff7aa2" />
        <Ball glossy p={[-0.075, 0.28, 0.54]} r={0.035} c="#22223b" s={[1.4, 0.25, 0.5]} />
        <Ball glossy p={[0.075, 0.28, 0.54]} r={0.035} c="#22223b" s={[1.4, 0.25, 0.5]} />
        <mesh position={[0.05, 0.12, -0.05]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <torusGeometry args={[0.36, 0.07, 10, 24, Math.PI * 1.2]} />
          <meshPhysicalMaterial color={fur} roughness={0.85} sheen={1} sheenColor="#ffffff" />
        </mesh>
      </group>
      {[0, 1, 2].map((i) => (
        <mesh key={i} ref={(el) => { bubbles.current[i] = el }}>
          <sphereGeometry args={[1, 16, 16]} />
          <meshBasicMaterial color="#cfe8ff" transparent opacity={0.6} />
        </mesh>
      ))}
    </Hop>
  )
}

function Butterfly({ color, radius, speed, offset, y, name }: { color: string; radius: number; speed: number; offset: number; y: number; name: string }) {
  const g = useRef<Group>(null)
  const l = useRef<Group>(null)
  const r = useRef<Group>(null)
  useFrame(({ clock }) => {
    const t = clock.elapsedTime * speed + offset
    if (g.current) {
      g.current.position.set(Math.cos(t) * radius, y + Math.sin(t * 2) * 0.3, Math.sin(t) * radius * 0.6 + 0.3)
      g.current.rotation.y = -t + Math.PI
      g.current.scale.setScalar(Math.max(popCurve(clock.elapsedTime, 2.6 + offset * 0.1), 0.0001))
    }
    const flap = Math.sin(clock.elapsedTime * 14 + offset) * 0.9
    if (l.current) l.current.rotation.z = flap
    if (r.current) r.current.rotation.z = -flap
  })
  return (
    <group ref={g}>
      <group ref={l}>
        <Ball glossy p={[-0.1, 0.02, 0]} r={0.1} c={color} s={[1, 0.15, 1.1]} />
        <Ball glossy p={[-0.08, 0.02, 0.09]} r={0.06} c="#ffffff" s={[1, 0.15, 1]} />
      </group>
      <group ref={r}>
        <Ball glossy p={[0.1, 0.02, 0]} r={0.1} c={color} s={[1, 0.15, 1.1]} />
        <Ball glossy p={[0.08, 0.02, 0.09]} r={0.06} c="#ffffff" s={[1, 0.15, 1]} />
      </group>
      <Ball glossy p={[0, 0, 0]} r={0.035} c="#22223b" s={[1, 1, 2.5]} />
      <NameTag name={name} y={0.32} delay={3.4 + offset * 0.1} emoji="🦋" />
    </group>
  )
}

export default function Critters() {
  return (
    <group>
      <Bunny />
      <Teddy />
      <Penguin />
      <Dino />
      <Cat />
      <Butterfly color="#ff7aa2" radius={2.6} speed={0.7} offset={0} y={1.6} name="Petal" />
      <Butterfly color="#7aa2ff" radius={2.2} speed={0.9} offset={2} y={1.9} name="Misty" />
      <Butterfly color="#ffd166" radius={3} speed={0.6} offset={4} y={1.3} name="Sunny" />
    </group>
  )
}
