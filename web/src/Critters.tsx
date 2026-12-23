import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import type { Group } from 'three'

type P = [number, number, number]

function Ball({ p, r, c, s = [1, 1, 1] }: { p: P; r: number; c: string; s?: P }) {
  return (
    <mesh position={p} scale={s}>
      <sphereGeometry args={[r, 20, 20]} />
      <meshStandardMaterial color={c} />
    </mesh>
  )
}

function Eyes({ y, z, x = 0.1, r = 0.04 }: { y: number; z: number; x?: number; r?: number }) {
  const g = useRef<Group>(null)
  useFrame(({ clock }) => {
    if (!g.current) return
    const blink = clock.elapsedTime % 3.6 > 3.45 ? 0.1 : 1
    g.current.scale.y += (blink - g.current.scale.y) * 0.5
  })
  return (
    <group ref={g} position={[0, y, z]}>
      <Ball p={[-x, 0, 0]} r={r} c="#22223b" />
      <Ball p={[x, 0, 0]} r={r} c="#22223b" />
      <Ball p={[-x + r * 0.35, r * 0.4, r * 0.6]} r={r * 0.35} c="#ffffff" />
      <Ball p={[x + r * 0.35, r * 0.4, r * 0.6]} r={r * 0.35} c="#ffffff" />
    </group>
  )
}

function Hop({ children, position, speed = 2, delay = 0, height = 0.12 }: { children: React.ReactNode; position: P; speed?: number; delay?: number; height?: number }) {
  const g = useRef<Group>(null)
  const jump = useRef(0)
  useFrame(({ clock }) => {
    if (!g.current) return
    const t = clock.elapsedTime * speed + delay
    jump.current *= 0.95
    g.current.position.y = position[1] + Math.abs(Math.sin(t)) * height + Math.sin(jump.current * 3) * jump.current * 0.9
    g.current.rotation.z = Math.sin(t) * 0.06
    g.current.rotation.y = jump.current * 6
  })
  return (
    <group
      ref={g}
      position={position}
      onClick={(e) => { e.stopPropagation(); jump.current = 1 }}
      onPointerOver={() => { document.body.style.cursor = 'pointer' }}
      onPointerOut={() => { document.body.style.cursor = '' }}
    >
      {children}
    </group>
  )
}

function Bunny() {
  return (
    <Hop position={[-2.4, 0.07, 0.8]} speed={2.5} delay={0}>
      <Ball p={[0, 0.22, 0]} r={0.22} c="#ffffff" s={[1, 0.95, 1]} />
      <Ball p={[0, 0.58, 0.02]} r={0.18} c="#ffffff" />
      <Ball p={[-0.08, 0.88, 0]} r={0.06} c="#ffffff" s={[0.7, 3, 0.5]} />
      <Ball p={[0.08, 0.88, 0]} r={0.06} c="#ffffff" s={[0.7, 3, 0.5]} />
      <Ball p={[-0.08, 0.88, 0.03]} r={0.035} c="#ffb3c6" s={[0.6, 2.8, 0.4]} />
      <Ball p={[0.08, 0.88, 0.03]} r={0.035} c="#ffb3c6" s={[0.6, 2.8, 0.4]} />
      <Eyes y={0.6} z={0.16} />
      <Ball p={[0, 0.54, 0.18]} r={0.03} c="#ff7aa2" />
      <Ball p={[-0.1, 0.52, 0.15]} r={0.04} c="#ffb3c6" s={[1.4, 0.8, 0.5]} />
      <Ball p={[0.1, 0.52, 0.15]} r={0.04} c="#ffb3c6" s={[1.4, 0.8, 0.5]} />
      <Ball p={[0, 0.2, -0.22]} r={0.07} c="#ffe5ec" />
    </Hop>
  )
}

function Teddy() {
  const brown = '#c68b59'
  return (
    <Hop position={[-1.2, 0.07, 1.0]} speed={1.6} delay={1} height={0.06}>
      <Ball p={[0, 0.25, 0]} r={0.25} c={brown} s={[1, 1.05, 0.9]} />
      <Ball p={[0, 0.25, 0.18]} r={0.14} c="#f1d3b3" s={[1, 1.1, 0.5]} />
      <Ball p={[0, 0.66, 0]} r={0.21} c={brown} />
      <Ball p={[-0.17, 0.82, 0]} r={0.08} c={brown} />
      <Ball p={[0.17, 0.82, 0]} r={0.08} c={brown} />
      <Ball p={[-0.17, 0.82, 0.03]} r={0.04} c="#f1d3b3" />
      <Ball p={[0.17, 0.82, 0.03]} r={0.04} c="#f1d3b3" />
      <Ball p={[0, 0.6, 0.17]} r={0.09} c="#f1d3b3" s={[1.2, 0.9, 0.7]} />
      <Eyes y={0.7} z={0.18} x={0.08} />
      <Ball p={[0, 0.63, 0.25]} r={0.03} c="#3d2b1f" />
      <Ball p={[-0.28, 0.3, 0.05]} r={0.09} c={brown} />
      <Ball p={[0.28, 0.3, 0.05]} r={0.09} c={brown} />
      <Ball p={[-0.14, 0.03, 0.1]} r={0.1} c={brown} />
      <Ball p={[0.14, 0.03, 0.1]} r={0.1} c={brown} />
      <mesh position={[0, 0.46, 0.14]} rotation={[0, 0, Math.PI / 2]}>
        <coneGeometry args={[0.06, 0.1, 3]} />
        <meshStandardMaterial color="#ff4d6d" />
      </mesh>
    </Hop>
  )
}

function Penguin() {
  return (
    <Hop position={[0.3, 0.07, 1.15]} speed={2} delay={2} height={0.08}>
      <Ball p={[0, 0.28, 0]} r={0.28} c="#2b2d42" s={[1, 1.15, 0.9]} />
      <Ball p={[0, 0.25, 0.1]} r={0.2} c="#ffffff" s={[1, 1.1, 0.7]} />
      <Ball p={[0, 0.66, 0]} r={0.18} c="#2b2d42" />
      <Ball p={[0, 0.64, 0.1]} r={0.12} c="#ffffff" s={[1.1, 0.9, 0.6]} />
      <Eyes y={0.7} z={0.15} x={0.07} />
      <mesh position={[0, 0.65, 0.2]} rotation={[Math.PI / 2, 0, 0]}>
        <coneGeometry args={[0.04, 0.1, 8]} />
        <meshStandardMaterial color="#ff9f1c" />
      </mesh>
      <Ball p={[-0.3, 0.3, 0]} r={0.08} c="#2b2d42" s={[0.5, 1.6, 1]} />
      <Ball p={[0.3, 0.3, 0]} r={0.08} c="#2b2d42" s={[0.5, 1.6, 1]} />
      <Ball p={[-0.1, 0.02, 0.12]} r={0.07} c="#ff9f1c" s={[1.3, 0.5, 1.5]} />
      <Ball p={[0.1, 0.02, 0.12]} r={0.07} c="#ff9f1c" s={[1.3, 0.5, 1.5]} />
    </Hop>
  )
}

function Dino() {
  const green = '#6ee7b7'
  const tail = useRef<Group>(null)
  useFrame(({ clock }) => {
    if (tail.current) tail.current.rotation.y = Math.sin(clock.elapsedTime * 4) * 0.4
  })
  return (
    <Hop position={[1.3, 0.07, 1.1]} speed={2.2} delay={3} height={0.1}>
      <Ball p={[0, 0.28, 0]} r={0.28} c={green} s={[1, 0.95, 1.2]} />
      <Ball p={[0, 0.2, 0.1]} r={0.2} c="#d8f9e8" s={[0.9, 0.9, 1]} />
      <Ball p={[0, 0.65, 0.2]} r={0.22} c={green} />
      <Ball p={[0, 0.6, 0.38]} r={0.12} c={green} s={[1.1, 0.8, 1]} />
      <Eyes y={0.72} z={0.38} x={0.1} r={0.045} />
      <Ball p={[-0.14, 0.55, 0.45]} r={0.035} c="#ffb3c6" s={[1.4, 0.8, 0.5]} />
      <Ball p={[0.14, 0.55, 0.45]} r={0.035} c="#ffb3c6" s={[1.4, 0.8, 0.5]} />
      {[0.5, 0.35, 0.2, 0.05].map((z, i) => (
        <mesh key={i} position={[0, 0.5 + (i === 0 ? 0.22 : 0.1 + i * 0.03) , z - (i === 0 ? 0.2 : 0.25)]}>
          <coneGeometry args={[0.06, 0.14, 4]} />
          <meshStandardMaterial color="#ff9f6b" />
        </mesh>
      ))}
      <group ref={tail} position={[0, 0.2, -0.3]}>
        <mesh position={[0, 0, -0.2]} rotation={[-Math.PI / 2, 0, 0]}>
          <coneGeometry args={[0.15, 0.5, 12]} />
          <meshStandardMaterial color={green} />
        </mesh>
      </group>
      <Ball p={[-0.14, 0.03, 0.05]} r={0.09} c={green} s={[1, 0.6, 1.4]} />
      <Ball p={[0.14, 0.03, 0.05]} r={0.09} c={green} s={[1, 0.6, 1.4]} />
    </Hop>
  )
}

function Butterfly({ color, radius, speed, offset, y }: { color: string; radius: number; speed: number; offset: number; y: number }) {
  const g = useRef<Group>(null)
  const l = useRef<Group>(null)
  const r = useRef<Group>(null)
  useFrame(({ clock }) => {
    const t = clock.elapsedTime * speed + offset
    if (g.current) {
      g.current.position.set(Math.cos(t) * radius, y + Math.sin(t * 2) * 0.3, Math.sin(t) * radius * 0.6 + 0.3)
      g.current.rotation.y = -t + Math.PI
    }
    const flap = Math.sin(clock.elapsedTime * 14 + offset) * 0.9
    if (l.current) l.current.rotation.z = flap
    if (r.current) r.current.rotation.z = -flap
  })
  return (
    <group ref={g}>
      <group ref={l}>
        <Ball p={[-0.1, 0.02, 0]} r={0.1} c={color} s={[1, 0.15, 1.1]} />
      </group>
      <group ref={r}>
        <Ball p={[0.1, 0.02, 0]} r={0.1} c={color} s={[1, 0.15, 1.1]} />
      </group>
      <Ball p={[0, 0, 0]} r={0.035} c="#22223b" s={[1, 1, 2.5]} />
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
      <Butterfly color="#ff7aa2" radius={2.6} speed={0.7} offset={0} y={1.6} />
      <Butterfly color="#7aa2ff" radius={2.2} speed={0.9} offset={2} y={1.9} />
      <Butterfly color="#ffd166" radius={3} speed={0.6} offset={4} y={1.3} />
    </group>
  )
}
