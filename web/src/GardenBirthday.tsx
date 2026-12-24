import { Sparkles } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { flagTexture, COLORS } from './Bunting'
import { GiftTap } from './GardenChristmas'
import { Cake } from './Party3D'
import { useLite } from './perf'
import { gust } from './Window'

/** The garden dressed for a birthday: a table with the cake, a pennant banner, balloons, gifts and confetti. */

const TABLE: [number, number] = [-1.8, 3.6]
const BALLOON = ['#ff5c8a', '#4dabf7', '#ffd43b', '#51cf66', '#cc5de8', '#ff922b']

function Table() {
  return (
    <group position={[TABLE[0], 0, TABLE[1]]}>
      <mesh position={[0, 0.4, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.95, 1.05, 0.8, 40]} />
        <meshStandardMaterial color="#ff8fb3" roughness={0.85} />
      </mesh>
      <mesh position={[0, 0.8, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[1.12, 1.12, 0.06, 40]} />
        <meshStandardMaterial color="#fff4fa" roughness={0.7} />
      </mesh>
      <mesh position={[0, 0.6, 0]} rotation-x={Math.PI / 2}>
        <torusGeometry args={[1.0, 0.03, 8, 48]} />
        <meshStandardMaterial color="#ffd166" roughness={0.4} metalness={0.4} />
      </mesh>
    </group>
  )
}

function Cluster({ x, z, seed, h = 2.5 }: { x: number; z: number; seed: number; h?: number }) {
  const g = useRef<THREE.Group>(null)
  const items = useMemo(
    () =>
      Array.from({ length: 5 }, (_, i) => {
        const a = (i / 5) * Math.PI * 2 + seed
        const end = new THREE.Vector3(Math.cos(a) * 0.45, h + (i % 2) * 0.35 + 0.2 * Math.sin(seed + i), Math.sin(a) * 0.45)
        const start = new THREE.Vector3(0, 0.12, 0)
        const dir = end.clone().sub(start)
        const len = dir.length()
        const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize())
        return { end, mid: start.clone().add(end).multiplyScalar(0.5), len, q, col: BALLOON[(i + seed * 3) % BALLOON.length | 0] }
      }),
    [seed, h],
  )
  useFrame(({ clock }) => {
    if (!g.current) return
    const t = clock.elapsedTime
    const w = gust(t)
    g.current.rotation.z = Math.sin(t * 0.9 + seed) * 0.05 * w
    g.current.rotation.x = Math.cos(t * 0.7 + seed) * 0.04 * w
  })
  return (
    <group position={[x, 0, z]}>
      <mesh position={[0, 0.06, 0]}>
        <cylinderGeometry args={[0.1, 0.14, 0.12, 12]} />
        <meshStandardMaterial color="#6b7280" roughness={0.6} />
      </mesh>
      <group ref={g} position={[0, 0.12, 0]}>
        {items.map((b, i) => (
          <group key={i}>
            <mesh position={[b.mid.x, b.mid.y - 0.12, b.mid.z]} quaternion={b.q}>
              <cylinderGeometry args={[0.005, 0.005, b.len, 4]} />
              <meshBasicMaterial color="#f1f1f1" />
            </mesh>
            <mesh position={[b.end.x, b.end.y - 0.12, b.end.z]} scale={[1, 1.22, 1]} castShadow>
              <sphereGeometry args={[0.3, 22, 18]} />
              <meshPhysicalMaterial color={b.col} roughness={0.2} clearcoat={1} clearcoatRoughness={0.1} />
            </mesh>
            <mesh position={[b.end.x, b.end.y - 0.12 - 0.37, b.end.z]}>
              <coneGeometry args={[0.04, 0.07, 8]} />
              <meshStandardMaterial color={b.col} roughness={0.5} />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  )
}

function Banner() {
  const letters = 'HAPPY BIRTHDAY'.split('')
  const X0 = -4.6
  const X1 = 4.6
  const flags = useMemo(() => {
    let k = 0
    return letters.map((ch, i) => {
      const u = (i + 0.5) / letters.length
      return { x: X0 + u * (X1 - X0), y: 3.55 - 0.7 * (1 - Math.pow(u * 2 - 1, 2)), tex: ch === ' ' ? null : flagTexture(ch, COLORS[k++ % COLORS.length]) }
    })
  }, [])
  const refs = useRef<(THREE.Mesh | null)[]>([])
  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    const w = gust(t)
    refs.current.forEach((m, i) => {
      if (!m) return
      m.rotation.z = Math.sin(t * 2.2 + i * 0.7) * 0.08 * w
      m.rotation.y = Math.sin(t * 1.6 + i) * 0.15 * w
    })
  })
  const line = useMemo(() => {
    const pts = [new THREE.Vector3(X0 - 0.1, 3.62, 0), ...flags.map((f) => new THREE.Vector3(f.x, f.y + 0.17, 0)), new THREE.Vector3(X1 + 0.1, 3.62, 0)]
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 80, 0.015, 6)
  }, [flags])
  return (
    <group position={[0, 0, 0.6]}>
      {[X0 - 0.1, X1 + 0.1].map((x) => (
        <mesh key={x} position={[x, 1.85, 0]} castShadow>
          <cylinderGeometry args={[0.05, 0.06, 3.7, 8]} />
          <meshStandardMaterial color="#e9d8c4" roughness={0.7} />
        </mesh>
      ))}
      <mesh geometry={line}>
        <meshStandardMaterial color="#fff4fa" roughness={0.6} />
      </mesh>
      {flags.map((f, i) =>
        f.tex ? (
          <mesh key={i} ref={(el) => { refs.current[i] = el }} position={[f.x, f.y - 0.18, 0]} castShadow>
            <planeGeometry args={[0.56, 0.66]} />
            <meshStandardMaterial map={f.tex} transparent alphaTest={0.3} side={THREE.DoubleSide} roughness={0.8} emissive="#ffffff" emissiveMap={f.tex} emissiveIntensity={0.3} />
          </mesh>
        ) : null,
      )}
    </group>
  )
}

export default function GardenBirthday() {
  const lite = useLite()
  const gifts = [
    { x: -3.2, z: 4.1, w: 0.5, h: 0.4, d: 0.5, c: '#74c0fc', rib: '#ffd43b', ry: 0.3 },
    { x: -2.9, z: 4.8, w: 0.36, h: 0.3, d: 0.36, c: '#ff8787', rib: '#ffffff', ry: -0.4 },
    { x: -0.5, z: 4.6, w: 0.44, h: 0.36, d: 0.44, c: '#da77f2', rib: '#ffe066', ry: 0.5 },
    { x: -0.6, z: 3.0, w: 0.3, h: 0.26, d: 0.3, c: '#51cf66', rib: '#ffffff', ry: -0.2 },
  ]
  return (
    <>
      <Table />
      <Cake at={[TABLE[0], 0.86, TABLE[1]]} size={1.55} delay={0.6} />
      {gifts.map((g, i) => (
        <group key={i} position={[0, 0.07, 0]}>
          <GiftTap s={1.6} {...g} />
        </group>
      ))}
      <Banner />
      <Cluster x={-4.4} z={2.2} seed={0.3} />
      <Cluster x={1.5} z={4.3} seed={1.7} h={2.2} />
      <Cluster x={3.2} z={0.6} seed={2.9} h={2.7} />
      <Cluster x={-5.2} z={-0.6} seed={4.1} h={2.4} />
      <Cluster x={1.2} z={-1.2} seed={5.3} h={2.0} />
      <Sparkles count={lite ? 40 : 90} scale={[12, 5, 9]} position={[0, 2.4, 1.5]} size={9} speed={0.7} color="#ff7aa2" />
      <Sparkles count={lite ? 30 : 70} scale={[12, 5, 9]} position={[0, 2.4, 1.5]} size={9} speed={0.6} color="#ffd166" />
      <Sparkles count={lite ? 30 : 70} scale={[12, 5, 9]} position={[0, 2.4, 1.5]} size={9} speed={0.5} color="#74c0fc" />
    </>
  )
}
