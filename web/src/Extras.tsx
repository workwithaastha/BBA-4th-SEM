import { Sparkles } from '@react-three/drei'
import { useFrame, useThree } from '@react-three/fiber'
import { useMemo, useRef, useEffect } from 'react'
import * as THREE from 'three'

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
        <mesh key={i} ref={(el) => { refs.current[i] = el }} geometry={geo}>
          <meshStandardMaterial color="#ff5c8a" emissive="#ff2e6e" emissiveIntensity={0.25} />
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
        <mesh key={i} ref={(el) => { refs.current[i] = el }} geometry={geo} position={[x, y, z]}>
          <meshStandardMaterial color={c} emissive={c} emissiveIntensity={0.2} />
        </mesh>
      ))}
    </>
  )
}

function Cloud({ y, z, speed, offset, scale }: { y: number; z: number; speed: number; offset: number; scale: number }) {
  const g = useRef<THREE.Group>(null)
  useFrame(({ clock }) => {
    if (g.current) g.current.position.x = ((clock.elapsedTime * speed + offset) % 12) - 6
  })
  return (
    <group ref={g} position={[0, y, z]} scale={scale}>
      {([[0, 0, 0.45], [0.5, 0.1, 0.35], [-0.5, 0.05, 0.35], [0.2, 0.25, 0.3]] as const).map(([x, yy, r], i) => (
        <mesh key={i} position={[x, yy, 0]}>
          <sphereGeometry args={[r, 16, 16]} />
          <meshStandardMaterial color="#ffffff" />
        </mesh>
      ))}
    </group>
  )
}

export function Sky() {
  return (
    <>
      <Cloud y={2.6} z={-3} speed={0.12} offset={0} scale={1.2} />
      <Cloud y={1.4} z={-4} speed={0.08} offset={5} scale={1.6} />
      <Cloud y={3.4} z={-3.5} speed={0.1} offset={9} scale={0.9} />
      <Sparkles count={50} scale={[8, 4.5, 4]} size={5} speed={0.4} color="#ff9ecb" position={[0, 1.2, 0]} />
    </>
  )
}

/** Fits the whole desk in any viewport: phones to 27in Macs. */
export function CameraFit() {
  const { camera, size } = useThree()
  useEffect(() => {
    const cam = camera as THREE.PerspectiveCamera
    const aspect = size.width / size.height
    const t = Math.tan((cam.fov * Math.PI) / 360)
    const dist = Math.max(4.6 / (t * aspect), 2.6 / t)
    cam.position.set(0, dist * 0.38, dist)
    cam.lookAt(0, 0.7, 0)
    cam.updateProjectionMatrix()
  }, [camera, size])
  return null
}
