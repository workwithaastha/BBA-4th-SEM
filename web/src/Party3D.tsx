import { RoundedBox } from '@react-three/drei'
import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { Pop } from './anim'
import { sfx } from './audio'
import { burst } from './Extras'
import { party, partyBus } from './special'

/** Birthday cake on the desk. Tap it to blow the candles out (everyone cheers); they relight by themselves. */
function Cake() {
  const [lit, setLit] = useState(true)
  const clock = useThree((st) => st.clock)
  const litAt = useRef(0)
  const flames = useRef<(THREE.Group | null)[]>([])
  const smoke = useRef<(THREE.Mesh | null)[]>([])
  const light = useRef<THREE.PointLight>(null)
  const candles = Array.from({ length: 5 }, (_, i) => {
    const a = (i / 5) * Math.PI * 2
    return [Math.cos(a) * 0.13, Math.sin(a) * 0.13] as const
  })
  const colors = ['#74c0fc', '#ffd43b', '#ff8787', '#69db7c', '#da77f2']

  useEffect(() => {
    if (lit) return
    const id = setTimeout(() => {
      setLit(true)
      sfx.sparkle()
    }, 9000)
    return () => clearTimeout(id)
  }, [lit])

  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    flames.current.forEach((f, i) => {
      if (!f) return
      f.visible = lit
      f.scale.set(1 + Math.sin(t * 14 + i) * 0.1, 1 + Math.sin(t * 11 + i * 2) * 0.18, 1)
    })
    if (light.current) light.current.intensity = lit ? 1.6 + Math.sin(t * 13) * 0.25 : 0
    smoke.current.forEach((m, i) => {
      if (!m) return
      const k = (t - litAt.current - i * 0.08) / 1.6
      const on = !lit && k > 0 && k < 1
      m.visible = on
      if (on) {
        const [cx, cz] = candles[i]
        m.position.set(cx + Math.sin(k * 8 + i) * 0.02, 0.43 + k * 0.4, cz)
        m.scale.setScalar(0.02 + k * 0.07)
        ;(m.material as THREE.MeshBasicMaterial).opacity = 0.5 * (1 - k)
      }
    })
  })

  const blow = (e: { stopPropagation: () => void }) => {
    e.stopPropagation()
    if (!lit) return
    litAt.current = clock.elapsedTime
    setLit(false)
    sfx.blow()
    sfx.chime()
    for (let i = 0; i < 4; i++) setTimeout(() => burst([-1.2 + i * 0.7 + Math.random() * 0.4, 1.2 + Math.random() * 0.8, 0.4 + Math.random()]), i * 150)
    party.cheer()
  }

  return (
    <Pop position={[-0.45, 0.07, 0.55]} delay={2.2}>
      <group
        onClick={blow}
        onPointerOver={() => { document.body.style.cursor = 'pointer' }}
        onPointerOut={() => { document.body.style.cursor = '' }}
      >
        <mesh position={[0, 0.015, 0]} receiveShadow>
          <cylinderGeometry args={[0.44, 0.44, 0.03, 40]} />
          <meshPhysicalMaterial color="#ffffff" roughness={0.2} clearcoat={1} />
        </mesh>
        <mesh position={[0, 0.115, 0]} castShadow>
          <cylinderGeometry args={[0.34, 0.34, 0.17, 40]} />
          <meshPhysicalMaterial color="#ff9ecb" roughness={0.6} sheen={1} sheenColor="#ffffff" />
        </mesh>
        <mesh position={[0, 0.2, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.34, 0.035, 10, 40]} />
          <meshPhysicalMaterial color="#fff6fb" roughness={0.45} />
        </mesh>
        {Array.from({ length: 12 }, (_, i) => {
          const a = (i / 12) * Math.PI * 2
          return (
            <mesh key={i} position={[Math.cos(a) * 0.34, 0.17, Math.sin(a) * 0.34]} scale={[1, 1.5 + (i % 3) * 0.5, 1]}>
              <sphereGeometry args={[0.03, 10, 10]} />
              <meshPhysicalMaterial color="#fff6fb" roughness={0.45} />
            </mesh>
          )
        })}
        <mesh position={[0, 0.3, 0]} castShadow>
          <cylinderGeometry args={[0.23, 0.23, 0.14, 36]} />
          <meshPhysicalMaterial color="#fff0f7" roughness={0.55} sheen={1} sheenColor="#ffd1e6" />
        </mesh>
        <mesh position={[0, 0.375, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.23, 0.03, 10, 36]} />
          <meshPhysicalMaterial color="#ff9ecb" roughness={0.45} />
        </mesh>
        {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
          <mesh key={`s${i}`} position={[Math.cos(i * 0.785) * 0.34, 0.05, Math.sin(i * 0.785) * 0.34]}>
            <sphereGeometry args={[0.022, 8, 8]} />
            <meshStandardMaterial color={colors[i % 5]} roughness={0.4} />
          </mesh>
        ))}
        {/* cherry */}
        <mesh position={[0, 0.42, 0]} castShadow>
          <sphereGeometry args={[0.045, 16, 16]} />
          <meshPhysicalMaterial color="#e03131" roughness={0.15} clearcoat={1} />
        </mesh>
        {candles.map(([x, z], i) => (
          <group key={i} position={[x, 0.37, z]}>
            <mesh position={[0, 0.06, 0]} castShadow>
              <cylinderGeometry args={[0.011, 0.011, 0.12, 8]} />
              <meshStandardMaterial color={colors[i]} roughness={0.5} />
            </mesh>
            <group ref={(el) => { flames.current[i] = el }} position={[0, 0.15, 0]}>
              <mesh>
                <coneGeometry args={[0.02, 0.07, 8]} />
                <meshBasicMaterial color="#ffd166" toneMapped={false} />
              </mesh>
              <mesh position={[0, -0.015, 0]}>
                <sphereGeometry args={[0.012, 8, 8]} />
                <meshBasicMaterial color="#fff6d8" toneMapped={false} />
              </mesh>
            </group>
          </group>
        ))}
        {candles.map((_, i) => (
          <mesh key={`sm${i}`} ref={(el) => { smoke.current[i] = el }} visible={false}>
            <sphereGeometry args={[1, 8, 8]} />
            <meshBasicMaterial color="#e8e8f0" transparent opacity={0.4} depthWrite={false} />
          </mesh>
        ))}
        <pointLight ref={light} position={[0, 0.65, 0]} color="#ffb870" distance={2.4} intensity={1.6} />
      </group>
    </Pop>
  )
}

/** A present; tap it and the lid jumps off with confetti. */
function GiftBody({ size, color, ribbon, setLid, at }: { size: [number, number, number]; color: string; ribbon: string; setLid: (el: THREE.Group | null) => void; at: { current: number } }) {
  const [w, h, d] = size
  return (
    <group
      onClick={(e) => {
        e.stopPropagation()
        at.current = -1 // replaced next frame by the scene clock
        sfx.sparkle()
        burst([e.point.x, e.point.y + 0.4, e.point.z])
      }}
      onPointerOver={() => { document.body.style.cursor = 'pointer' }}
      onPointerOut={() => { document.body.style.cursor = '' }}
    >
      <RoundedBox args={[w, h, d]} radius={0.02} position={[0, h / 2, 0]} castShadow receiveShadow>
        <meshPhysicalMaterial color={color} roughness={0.35} clearcoat={0.5} />
      </RoundedBox>
      <mesh position={[0, h / 2, 0]}>
        <boxGeometry args={[w * 0.18, h + 0.004, d + 0.004]} />
        <meshStandardMaterial color={ribbon} roughness={0.3} />
      </mesh>
      <group ref={setLid} position={[0, h, 0]}>
        <RoundedBox args={[w * 1.06, h * 0.22, d * 1.06]} radius={0.015} position={[0, h * 0.11, 0]} castShadow>
          <meshPhysicalMaterial color={color} roughness={0.35} clearcoat={0.5} />
        </RoundedBox>
        <mesh position={[0, h * 0.11, 0]}>
          <boxGeometry args={[w * 0.18, h * 0.23, d * 1.08]} />
          <meshStandardMaterial color={ribbon} roughness={0.3} />
        </mesh>
        <mesh position={[0, h * 0.11, 0]}>
          <boxGeometry args={[w * 1.08, h * 0.23, d * 0.18]} />
          <meshStandardMaterial color={ribbon} roughness={0.3} />
        </mesh>
        {[-1, 1].map((s) => (
          <mesh key={s} position={[s * 0.07, h * 0.3, 0]} rotation={[0, 0, s * 0.6]}>
            <torusGeometry args={[0.07, 0.018, 8, 18]} />
            <meshStandardMaterial color={ribbon} roughness={0.3} />
          </mesh>
        ))}
      </group>
    </group>
  )
}

function Gifts() {
  const lids = useRef<(THREE.Group | null)[]>([])
  const ats = useRef([{ current: -99 }, { current: -99 }, { current: -99 }])
  useFrame((s) => {
    lids.current.forEach((l, i) => {
      if (!l) return
      const a = ats.current[i]
      if (a.current === -1) a.current = s.clock.elapsedTime
      const k = s.clock.elapsedTime - a.current
      const h = [0.42, 0.34, 0.3][i]
      l.position.y = h + (k >= 0 && k < 1.1 ? Math.sin((k / 1.1) * Math.PI) * 0.6 : 0)
      l.rotation.z = k >= 0 && k < 1.1 ? Math.sin(k * 10) * 0.4 * (1 - k / 1.1) : 0
    })
  })
  const defs: [[number, number, number], [number, number, number], string, string, number][] = [
    [[3.05, 0.07, -1.05], [0.62, 0.42, 0.5], '#74c0fc', '#ffd43b', 2.4],
    [[2.45, 0.07, -1.3], [0.45, 0.34, 0.42], '#ff8787', '#ffffff', 2.5],
    [[3.15, 0.49, -1.05], [0.36, 0.3, 0.34], '#da77f2', '#ffe066', 2.6],
  ]
  return (
    <>
      {defs.map(([p, size, color, ribbon, delay], i) => (
        <Pop key={i} position={p} delay={delay}>
          <GiftBody size={size} color={color} ribbon={ribbon} setLid={(el) => { lids.current[i] = el }} at={ats.current[i]} />
        </Pop>
      ))}
    </>
  )
}

type B = { id: number; x: number; z: number; color: string; born: number }
const BCOL = ['#ff5c8a', '#4dabf7', '#ffd43b', '#51cf66', '#cc5de8', '#ff922b']

function FloatBalloon({ b, onPop }: { b: B; onPop: (id: number) => void }) {
  const g = useRef<THREE.Group>(null)
  const t0 = useRef<number | null>(null)
  useFrame(({ clock }) => {
    if (!g.current) return
    const t = clock.elapsedTime
    if (t0.current === null) t0.current = t
    const age = t - t0.current
    const inflate = Math.min(age / 1.1, 1)
    const rise = Math.max(age - 1.1, 0)
    const y = 0.35 + Math.min(inflate, 1) * 0.2 + rise * rise * 0.12 + rise * 0.25
    g.current.position.set(b.x + Math.sin(age * 1.3 + b.id) * 0.18, y, b.z + Math.cos(age * 0.9 + b.id) * 0.1)
    g.current.scale.setScalar(0.05 + inflate * 0.95 * (1 + Math.sin(age * 28) * (inflate < 1 ? 0.04 : 0)))
    g.current.rotation.z = Math.sin(age * 1.8 + b.id) * 0.12
    if (y > 4.2) onPop(-b.id)
  })
  return (
    <group ref={g} position={[b.x, 0.35, b.z]} scale={0.05}>
      <mesh
        position={[0, 0.3, 0]}
        scale={[1, 1.2, 1]}
        castShadow
        onClick={(e) => {
          e.stopPropagation()
          burst([e.point.x, e.point.y, e.point.z])
          onPop(b.id)
        }}
        onPointerOver={() => { document.body.style.cursor = 'pointer' }}
        onPointerOut={() => { document.body.style.cursor = '' }}
      >
        <sphereGeometry args={[0.24, 24, 24]} />
        <meshPhysicalMaterial color={b.color} roughness={0.12} clearcoat={1} clearcoatRoughness={0.08} />
      </mesh>
      <mesh position={[0, 0.02, 0]} rotation={[Math.PI, 0, 0]}>
        <coneGeometry args={[0.04, 0.06, 8]} />
        <meshPhysicalMaterial color={b.color} roughness={0.3} />
      </mesh>
      <mesh position={[0, -0.28, 0]}>
        <cylinderGeometry args={[0.004, 0.004, 0.6, 4]} />
        <meshBasicMaterial color="#ffffff" />
      </mesh>
    </group>
  )
}

/** "Blow a balloon" from the party bar: a new balloon inflates on the desk, then floats up. Tap to pop. */
function BalloonField() {
  const [list, setList] = useState<B[]>([])
  const id = useRef(1)
  useEffect(() => {
    const on = () => {
      sfx.inflate()
      const n = id.current++
      setList((l) => [...l.slice(-9), { id: n, x: (Math.random() - 0.5) * 5, z: -0.4 + Math.random() * 1.6, color: BCOL[n % BCOL.length], born: n }])
    }
    partyBus.addEventListener('balloon', on)
    return () => partyBus.removeEventListener('balloon', on)
  }, [])
  const pop = (n: number) => setList((l) => l.filter((b) => b.id !== Math.abs(n)))
  return (
    <>
      {list.map((b) => (
        <FloatBalloon key={b.id} b={b} onPop={pop} />
      ))}
    </>
  )
}

/** Slowly circling coloured lights: a gentle disco glow over the desk. */
function PartyLights({ night }: { night: boolean }) {
  const refs = useRef<(THREE.PointLight | null)[]>([])
  const cols = ['#ff4d8d', '#4dabf7', '#ffd43b']
  useFrame(({ clock }) => {
    const t = clock.elapsedTime * 0.5
    refs.current.forEach((l, i) => {
      if (!l) return
      const a = t + (i * Math.PI * 2) / 3
      l.position.set(Math.cos(a) * 3.6, 2.4 + Math.sin(t * 2 + i) * 0.4, Math.sin(a) * 1.2 + 0.3)
    })
  })
  return (
    <>
      {cols.map((c, i) => (
        <pointLight key={c} ref={(el) => { refs.current[i] = el }} color={c} intensity={night ? 7 : 3} distance={7} decay={1.6} />
      ))}
    </>
  )
}

export default function Party3D({ night }: { night: boolean }) {
  return (
    <>
      <Cake />
      <Gifts />
      <BalloonField />
      <PartyLights night={night} />
    </>
  )
}
