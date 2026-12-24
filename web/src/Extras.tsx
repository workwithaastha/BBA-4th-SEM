import { Sparkles } from '@react-three/drei'
import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { easeOutCubic, Pop } from './anim'
import { sfx } from './audio'
import { useLite } from './perf'
import { glowTexture } from './textures'

function heartShape() {
  const s = new THREE.Shape()
  s.moveTo(0, 0.25)
  s.bezierCurveTo(0, 0.37, -0.25, 0.4, -0.25, 0.18)
  s.bezierCurveTo(-0.25, -0.05, 0, -0.1, 0, -0.3)
  s.bezierCurveTo(0, -0.1, 0.25, -0.05, 0.25, 0.18)
  s.bezierCurveTo(0.25, 0.4, 0, 0.37, 0, 0.25)
  return s
}

function starShape() {
  const s = new THREE.Shape()
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? 0.12 : 0.3
    const a = (i / 10) * Math.PI * 2 + Math.PI / 2
    const x = Math.cos(a) * r
    const y = Math.sin(a) * r
    if (i === 0) s.moveTo(x, y)
    else s.lineTo(x, y)
  }
  s.closePath()
  return s
}

const extrude = { depth: 0.08, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 3 }

/** Hearts floating up from the teddy. */
export function Hearts() {
  const geo = useMemo(() => new THREE.ExtrudeGeometry(heartShape(), extrude), [])
  const refs = useRef<(THREE.Mesh | null)[]>([])
  useFrame(({ clock }) => {
    refs.current.forEach((m, i) => {
      if (!m) return
      const p = (clock.elapsedTime * 0.25 + i / 6) % 1
      m.position.set(-1.2 + Math.sin(p * 6 + i) * 0.25, 1.1 + p * 1.6, 1.0)
      m.scale.setScalar(Math.sin(p * Math.PI) * 0.7)
      m.rotation.y = clock.elapsedTime * 1.5 + i
    })
  })
  return (
    <>
      {Array.from({ length: 6 }, (_, i) => (
        <mesh key={i} ref={(el) => { refs.current[i] = el }} geometry={geo} castShadow>
          <meshPhysicalMaterial color="#ff5c8a" emissive="#ff2e6e" emissiveIntensity={0.25} roughness={0.3} clearcoat={1} />
        </mesh>
      ))}
    </>
  )
}

/** Spinning candy stars around the scene. */
export function Stars() {
  const geo = useMemo(() => new THREE.ExtrudeGeometry(starShape(), extrude), [])
  const spots: [number, number, number, string][] = [
    [-3.2, 2.2, -1, '#ffd166'], [3.1, 2.6, -1.2, '#ff9ecb'], [-2.2, 3.2, -2, '#b8a9ff'],
    [2.2, 1.7, 1.5, '#ffd166'], [0.2, 3.3, -2, '#6ee7b7'], [3.6, 0.8, 0.5, '#ff9ecb'],
  ]
  const refs = useRef<(THREE.Mesh | null)[]>([])
  useFrame(({ clock }) => {
    refs.current.forEach((m, i) => {
      if (!m) return
      m.rotation.y = clock.elapsedTime * (0.8 + i * 0.15)
      m.rotation.z = Math.sin(clock.elapsedTime + i) * 0.3
      m.position.y = spots[i][1] + Math.sin(clock.elapsedTime * 1.2 + i) * 0.15
    })
  })
  return (
    <>
      {spots.map(([x, y, z, c], i) => (
        <mesh key={i} ref={(el) => { refs.current[i] = el }} geometry={geo} position={[x, y, z]} scale={0.5}>
          <meshPhysicalMaterial color={c} emissive={c} emissiveIntensity={0.25} roughness={0.3} clearcoat={1} />
        </mesh>
      ))}
    </>
  )
}

function Face({ z, eye = 0.15, r = 0.04 }: { z: number; eye?: number; r?: number }) {
  return (
    <group position={[0, 0, z]}>
      {[-eye, eye].map((x) => (
        <mesh key={x} position={[x, 0.05, 0]}>
          <sphereGeometry args={[r, 12, 12]} />
          <meshBasicMaterial color="#22223b" />
        </mesh>
      ))}
      {[-eye * 1.8, eye * 1.8].map((x) => (
        <mesh key={x} position={[x, -0.03, 0]} scale={[1.4, 0.8, 0.4]}>
          <sphereGeometry args={[r * 1.3, 12, 12]} />
          <meshBasicMaterial color="#ff9ecb" />
        </mesh>
      ))}
      <mesh position={[0, -0.04, 0]} rotation={[0, 0, Math.PI]}>
        <torusGeometry args={[eye * 0.55, r * 0.35, 6, 12, Math.PI]} />
        <meshBasicMaterial color="#22223b" />
      </mesh>
    </group>
  )
}

function Cloud({ y, z, speed, offset, scale, night }: { y: number; z: number; speed: number; offset: number; scale: number; night: boolean }) {
  const g = useRef<THREE.Group>(null)
  useFrame(({ clock }) => {
    if (g.current) {
      g.current.position.x = ((clock.elapsedTime * speed + offset) % 12) - 6
      g.current.position.y = y + Math.sin(clock.elapsedTime * 0.8 + offset) * 0.08
    }
  })
  return (
    <group ref={g} position={[0, y, z]} scale={scale}>
      {([[0, 0, 0.45], [0.5, 0.1, 0.35], [-0.5, 0.05, 0.35], [0.2, 0.25, 0.3]] as const).map(([x, yy, r], i) => (
        <mesh key={i} position={[x, yy, 0]}>
          <sphereGeometry args={[r, 20, 20]} />
          <meshPhysicalMaterial color={night ? '#9aa3d8' : '#ffffff'} roughness={0.9} sheen={1} sheenColor={night ? '#5a62b8' : '#ffd9ec'} />
        </mesh>
      ))}
      <Face z={0.44} />
    </group>
  )
}

export function Sun({ position = [-3.7, 3.0, -3.5], scale = 1 }: { position?: [number, number, number]; scale?: number }) {
  const rays = useRef<THREE.Group>(null)
  useFrame(({ clock }) => {
    if (rays.current) rays.current.rotation.z = clock.elapsedTime * 0.3
  })
  return (
    <group position={position} scale={scale}>
      <mesh>
        <sphereGeometry args={[0.6, 32, 32]} />
        <meshStandardMaterial color="#ffd166" emissive="#ffb703" emissiveIntensity={0.6} />
      </mesh>
      <Face z={0.56} eye={0.2} r={0.055} />
      <group ref={rays}>
        {Array.from({ length: 10 }, (_, i) => (
          <group key={i} rotation={[0, 0, (i / 10) * Math.PI * 2]}>
            <mesh position={[0.95, 0, 0]} rotation={[0, 0, -Math.PI / 2]}>
              <coneGeometry args={[0.1, 0.32, 8]} />
              <meshStandardMaterial color="#ffb703" emissive="#ffb703" emissiveIntensity={0.5} />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  )
}

export function Rainbow() {
  const colors = ['#ff6b6b', '#ffa94d', '#ffe066', '#69db7c', '#4dabf7', '#9775fa']
  return (
    <group>
      {colors.map((c, i) => (
        <mesh key={c}>
          <torusGeometry args={[3.6 - i * 0.2, 0.1, 12, 64, Math.PI]} />
          <meshStandardMaterial color={c} emissive={c} emissiveIntensity={0.25} transparent opacity={0.85} />
        </mesh>
      ))}
    </group>
  )
}

export function Moon({ position = [3.7, 3.0, -3.5], scale = 1 }: { position?: [number, number, number]; scale?: number }) {
  const glow = useMemo(() => glowTexture(), [])
  const halo = useRef<THREE.Sprite>(null)
  const core = useRef<THREE.MeshStandardMaterial>(null)
  useFrame(({ clock }) => {
    const k = 1 + Math.sin(clock.elapsedTime * 0.9) * 0.05
    if (halo.current) halo.current.scale.setScalar(6.2 * k)
    if (core.current) core.current.emissiveIntensity = 1.05 + Math.sin(clock.elapsedTime * 0.9) * 0.1
  })
  return (
    <group position={position} scale={scale}>
      <mesh>
        <sphereGeometry args={[0.6, 32, 32]} />
        <meshStandardMaterial ref={core} color="#fff8dc" emissive="#ffeeb0" emissiveIntensity={1.05} />
      </mesh>
      <mesh>
        <sphereGeometry args={[0.95, 24, 24]} />
        <meshBasicMaterial color="#fff2b8" transparent opacity={0.2} depthWrite={false} />
      </mesh>
      <mesh>
        <sphereGeometry args={[1.5, 24, 24]} />
        <meshBasicMaterial color="#d6ddff" transparent opacity={0.09} depthWrite={false} />
      </mesh>
      <mesh>
        <sphereGeometry args={[2.3, 24, 24]} />
        <meshBasicMaterial color="#a9b8ff" transparent opacity={0.045} depthWrite={false} />
      </mesh>
      {/* wide bright bloom, so the moon seems to glow into the purple sky */}
      <sprite ref={halo} position={[0, 0, -0.1]} scale={[6.2, 6.2, 1]}>
        <spriteMaterial map={glow} color="#cdd6ff" transparent opacity={0.6} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
      </sprite>
      <sprite position={[0, 0, -0.05]} scale={[3.2, 3.2, 1]}>
        <spriteMaterial map={glow} color="#fff3c4" transparent opacity={0.55} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
      </sprite>
      {/* cool moonlight falling on the desk */}
      <pointLight position={[-1.2, -0.6, 2.4]} color="#b9c6ff" intensity={14} distance={14} decay={1.6} />
      <Face z={0.56} eye={0.2} r={0.055} />
    </group>
  )
}

export function Sky({ night = false }: { night?: boolean }) {
  const lite = useLite()
  return (
    <>
      <Cloud y={2.6} z={-5.3} speed={0.12} offset={0} scale={1.2} night={night} />
      <Cloud y={1.4} z={-6} speed={0.08} offset={5} scale={1.6} night={night} />
      <Cloud y={3.4} z={-5.6} speed={0.1} offset={9} scale={0.9} night={night} />
      <Sparkles
        count={lite ? 25 : night ? 60 : 40}
        scale={[8, 4.5, 4]}
        size={night ? 6 : 5}
        speed={0.4}
        color={night ? '#fff2a8' : '#ff9ecb'}
        position={[0, 1.2, 0]}
      />
    </>
  )
}

/** Three balloons tied to the desk corner, swaying. */
export function Balloons() {
  const refs = useRef<(THREE.Group | null)[]>([])
  const cols = ['#ff5c8a', '#7aa2ff', '#ffd166']
  useFrame(({ clock }) => {
    refs.current.forEach((g, i) => {
      if (g) g.rotation.z = (i - 1) * 0.22 + Math.sin(clock.elapsedTime * 0.9 + i * 1.7) * 0.07
    })
  })
  return (
    <Pop position={[-2.85, 0.07, -0.1]} delay={2}>
      {cols.map((c, i) => (
        <group key={c} ref={(el) => { refs.current[i] = el }}>
          <mesh position={[0, 0.85 + i * 0.1, 0]}>
            <cylinderGeometry args={[0.008, 0.008, 1.7 + i * 0.2, 4]} />
            <meshBasicMaterial color="#ffffff" />
          </mesh>
          <mesh position={[0, 1.95 + i * 0.2, 0]} scale={[1, 1.2, 1]} castShadow>
            <sphereGeometry args={[0.3, 32, 32]} />
            <meshPhysicalMaterial color={c} roughness={0.15} clearcoat={1} clearcoatRoughness={0.1} />
          </mesh>
        </group>
      ))}
    </Pop>
  )
}

// ---- Confetti: critters call burst() when clicked
const bus = new EventTarget()
export function burst(p: [number, number, number]) {
  sfx.pop()
  bus.dispatchEvent(new CustomEvent('burst', { detail: p }))
}

export function Confetti() {
  const N = 160
  const ref = useRef<THREE.InstancedMesh>(null)
  const dummy = useMemo(() => new THREE.Object3D(), [])
  const next = useRef(0)
  const data = useMemo(
    () => Array.from({ length: N }, () => ({ p: new THREE.Vector3(), v: new THREE.Vector3(), life: 0, rot: 0, spin: 0 })),
    [],
  )
  useEffect(() => {
    const color = new THREE.Color()
    const mesh = ref.current
    const handler = (e: Event) => {
      const [x, y, z] = (e as CustomEvent<[number, number, number]>).detail
      for (let k = 0; k < 40; k++) {
        const i = next.current++ % N
        const d = data[i]
        d.p.set(x, y, z)
        d.v.set((Math.random() - 0.5) * 3.2, 2.2 + Math.random() * 3, (Math.random() - 0.5) * 3.2)
        d.life = 1.6 + Math.random() * 0.9
        d.spin = (Math.random() - 0.5) * 14
        d.rot = Math.random() * 6
        color.setHSL(Math.random(), 0.85, 0.65)
        mesh?.setColorAt(i, color)
      }
      if (mesh?.instanceColor) mesh.instanceColor.needsUpdate = true
    }
    bus.addEventListener('burst', handler)
    return () => bus.removeEventListener('burst', handler)
  }, [data])
  useFrame((_, dt) => {
    const mesh = ref.current
    if (!mesh) return
    data.forEach((d, i) => {
      if (d.life > 0) {
        d.life -= dt
        d.v.y -= 6 * dt
        d.p.addScaledVector(d.v, dt)
        d.rot += d.spin * dt
        dummy.position.copy(d.p)
        dummy.rotation.set(d.rot, d.rot * 0.7, d.rot * 0.4)
        dummy.scale.setScalar(Math.max(Math.min(d.life, 1), 0) * 0.12)
      } else {
        dummy.scale.setScalar(0.0001)
      }
      dummy.updateMatrix()
      mesh.setMatrixAt(i, dummy.matrix)
    })
    mesh.instanceMatrix.needsUpdate = true
  })
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, N]} frustumCulled={false}>
      <planeGeometry args={[1, 0.6]} />
      <meshStandardMaterial side={THREE.DoubleSide} />
    </instancedMesh>
  )
}

/**
 * Close-up "sitting at the desk" camera. Distance is computed from the viewport so every item
 * (x within +-3.9, up to the balloons) fits, from phones to big Mac displays. Dolly-in intro, then fixed.
 */
export function CameraFit() {
  const { camera, size } = useThree()
  const dist = useRef(8)
  const narrow = useRef(false)
  useEffect(() => {
    const cam = camera as THREE.PerspectiveCamera
    const aspect = size.width / size.height
    const t = Math.tan((cam.fov * Math.PI) / 360)
    // Tall, narrow screens (phones, tablets held upright) would show a tiny desk with black above and below.
    // There we crop the edges a little and drift the view slowly from side to side so everything is still seen.
    narrow.current = aspect < 0.95
    const half = narrow.current ? 2.6 : 3.9
    dist.current = Math.max(half / (t * aspect), 2.3 / t)
  }, [camera, size])
  useFrame(({ clock }) => {
    const k = easeOutCubic(Math.min(clock.elapsedTime / 3.4, 1))
    const d = dist.current * (1 + (1 - k) * 0.8)
    const el = (20 + (1 - k) * 25) * (Math.PI / 180)
    const pan = narrow.current ? k * (0.55 + Math.sin(clock.elapsedTime * 0.22) * 1.5) : 0
    camera.position.set(-(1 - k) * 2.5 + pan, 0.7 + Math.sin(el) * d, 0.2 + Math.cos(el) * d)
    camera.lookAt(pan, 0.7, 0.2)
  })
  return null
}
