import { ContactShadows, Environment, Html, Lightformer, RoundedBox } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { Pop } from './anim'
import Critters from './Critters'
import { Balloons, burst, Confetti, Hearts, Rainbow, Sky, Stars } from './Extras'
import { glowTexture, weaveTextures, woodTextures } from './textures'
import Bunting from './Bunting'
import Window from './Window'

const bookColors = ['#ff7aa2', '#7aa2ff', '#ffd166', '#6ee7b7']

function Books() {
  return (
    <Pop position={[-1.5, 0.12, 0.2]} delay={0.6}>
      {bookColors.map((c, i) => (
        <RoundedBox
          key={c}
          args={[1.2 - i * 0.05, 0.2, 0.85]}
          radius={0.04}
          position={[i % 2 ? 0.05 : -0.05, i * 0.21, 0]}
          rotation={[0, (i - 1.5) * 0.12, 0]}
          castShadow
          receiveShadow
        >
          <meshPhysicalMaterial color={c} roughness={0.45} clearcoat={0.4} />
        </RoundedBox>
      ))}
    </Pop>
  )
}

/** Animated "video" playing on the laptop: gradient, twinkles, bouncing smiley ball, progress bar. */
function Screen() {
  const { canvas, tex } = useMemo(() => {
    const canvas = document.createElement('canvas')
    canvas.width = 320
    canvas.height = 200
    const tex = new THREE.CanvasTexture(canvas)
    tex.colorSpace = THREE.SRGBColorSpace
    return { canvas, tex }
  }, [])
  useFrame(({ clock }) => {
    const c = canvas.getContext('2d')
    if (!c) return
    const t = clock.elapsedTime
    const W = 320
    const H = 200
    const g = c.createLinearGradient(0, 0, W, H)
    g.addColorStop(0, `hsl(${(t * 20) % 360},85%,78%)`)
    g.addColorStop(1, `hsl(${(t * 20 + 70) % 360},85%,70%)`)
    c.fillStyle = g
    c.fillRect(0, 0, W, H)
    for (let i = 0; i < 9; i++) {
      const a = 0.4 + 0.6 * Math.abs(Math.sin(t * 2 + i))
      c.fillStyle = `rgba(255,255,255,${a})`
      c.beginPath()
      c.arc((i * 97 + 40) % W, (i * 53 + 20) % 110, 2 + a * 2.5, 0, Math.PI * 2)
      c.fill()
    }
    const bx = W / 2 + Math.sin(t * 1.5) * 90
    const by = 130 - Math.abs(Math.sin(t * 3)) * 70
    c.fillStyle = 'rgba(0,0,0,0.15)'
    c.beginPath()
    c.ellipse(bx, 162, Math.max(10, 28 - (130 - by) * 0.18), 7, 0, 0, Math.PI * 2)
    c.fill()
    c.fillStyle = '#ff5c8a'
    c.beginPath()
    c.arc(bx, by, 28, 0, Math.PI * 2)
    c.fill()
    c.fillStyle = '#22223b'
    c.beginPath()
    c.arc(bx - 9, by - 4, 3.5, 0, Math.PI * 2)
    c.fill()
    c.beginPath()
    c.arc(bx + 9, by - 4, 3.5, 0, Math.PI * 2)
    c.fill()
    c.strokeStyle = '#22223b'
    c.lineWidth = 2.5
    c.beginPath()
    c.arc(bx, by + 2, 9, 0.15 * Math.PI, 0.85 * Math.PI)
    c.stroke()
    const pulse = 0.75 + 0.25 * Math.sin(t * 4)
    c.save()
    c.textAlign = 'center'
    c.font = 'bold 26px system-ui, sans-serif'
    c.shadowColor = 'rgba(80,30,140,0.55)'
    c.shadowBlur = 8
    c.fillStyle = `rgba(255,255,255,${pulse})`
    c.fillText('\u25B6 START STUDY', W / 2, 38)
    c.restore()
    c.fillStyle = 'rgba(255,255,255,0.45)'
    c.fillRect(20, 184, W - 40, 6)
    c.fillStyle = '#ffffff'
    c.fillRect(20, 184, ((t / 8) % 1) * (W - 40), 6)
    tex.needsUpdate = true
  })
  return (
    <mesh position={[0, 0.55, 0.04]}>
      <planeGeometry args={[1.5, 0.92]} />
      <meshBasicMaterial map={tex} toneMapped={false} />
    </mesh>
  )
}

function Laptop({ onOpen, night, greeting }: { onOpen: () => void; night: boolean; greeting: string }) {
  return (
    <Pop position={[0.2, 0.07, -0.5]} delay={0.8}>
      <group
        scale={1.35}
        onClick={(e) => {
          e.stopPropagation()
          document.body.style.cursor = ''
          onOpen()
        }}
        onPointerOver={() => { document.body.style.cursor = 'pointer' }}
        onPointerOut={() => { document.body.style.cursor = '' }}
      >
      <RoundedBox args={[1.7, 0.1, 1.1]} radius={0.04} castShadow receiveShadow>
        <meshStandardMaterial color="#cfd6e4" metalness={0.5} roughness={0.35} />
      </RoundedBox>
      <group position={[0, 0.05, -0.55]} rotation={[-0.25, 0, 0]}>
        <RoundedBox args={[1.7, 1.1, 0.07]} radius={0.04} position={[0, 0.55, 0]} castShadow>
          <meshStandardMaterial color="#cfd6e4" metalness={0.5} roughness={0.35} />
        </RoundedBox>
        <Screen />
        <pointLight position={[0, 0.5, 0.6]} intensity={night ? 3.5 : 1.2} color="#ffb3d9" distance={night ? 4 : 2.5} />
      </group>
      </group>
      <Html position={[0, 2.0, -0.4]} center zIndexRange={[5, 0]} style={{ pointerEvents: 'none' }}>
        <div className="pet-tag hint" style={{ ['--d' as string]: '3s' }}>
          <span>💻</span> {greeting}! Click the laptop to study · drag the cuties!
        </div>
      </Html>
    </Pop>
  )
}

function Mug() {
  const puffs = useRef<(THREE.Mesh | null)[]>([])
  useFrame(({ clock }) => {
    puffs.current.forEach((m, i) => {
      if (!m) return
      const p = (clock.elapsedTime * 0.35 + i / 3) % 1
      m.position.set(Math.sin(p * 7 + i * 2) * 0.06, 0.5 + p * 0.6, 0)
      m.scale.setScalar(0.04 + p * 0.1)
      ;(m.material as THREE.MeshBasicMaterial).opacity = 0.5 * (1 - p)
    })
  })
  return (
    <Pop position={[1.9, 0.07, 0.6]} delay={1.0}>
      <mesh position={[0, 0.2, 0]} castShadow>
        <cylinderGeometry args={[0.2, 0.18, 0.4, 32]} />
        <meshPhysicalMaterial color="#ffffff" roughness={0.2} clearcoat={1} />
      </mesh>
      <mesh position={[0, 0.38, 0]}>
        <cylinderGeometry args={[0.17, 0.17, 0.02, 32]} />
        <meshStandardMaterial color="#6f4e37" roughness={0.3} />
      </mesh>
      <mesh position={[0.23, 0.2, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <torusGeometry args={[0.1, 0.03, 10, 20]} />
        <meshPhysicalMaterial color="#ffffff" roughness={0.2} clearcoat={1} />
      </mesh>
      {[0, 1, 2].map((i) => (
        <mesh key={i} ref={(el) => { puffs.current[i] = el }}>
          <sphereGeometry args={[1, 12, 12]} />
          <meshBasicMaterial color="#ffffff" transparent opacity={0.5} />
        </mesh>
      ))}
    </Pop>
  )
}

function Plant() {
  const leaves = useRef<THREE.Group>(null)
  useFrame(({ clock }) => {
    if (leaves.current) leaves.current.rotation.z = Math.sin(clock.elapsedTime * 1.2) * 0.05
  })
  return (
    <Pop position={[2.1, 0.07, -0.7]} delay={1.1}>
      <mesh position={[0, 0.2, 0]} castShadow>
        <cylinderGeometry args={[0.25, 0.18, 0.4, 20]} />
        <meshStandardMaterial color="#ff9f6b" roughness={0.7} />
      </mesh>
      <group ref={leaves} position={[0, 0.4, 0]}>
        {[0, 1, 2, 3, 4].map((i) => (
          <mesh key={i} position={[Math.sin(i * 1.3) * 0.15, 0.2 + (i % 2) * 0.1, Math.cos(i * 1.3) * 0.15]} castShadow>
            <sphereGeometry args={[0.18, 16, 16]} />
            <meshStandardMaterial color="#4cc38a" roughness={0.6} />
          </mesh>
        ))}
        <mesh position={[0.1, 0.52, 0.05]}>
          <sphereGeometry args={[0.06, 12, 12]} />
          <meshStandardMaterial color="#ff5c8a" emissive="#ff5c8a" emissiveIntensity={0.3} />
        </mesh>
      </group>
    </Pop>
  )
}

/** Desk lamp that really glows: bright bulb, soft halo, and a warm pool of light on the desk. It breathes a little. */
function Lamp({ night }: { night: boolean }) {
  const halo = useRef<THREE.Sprite>(null)
  const light = useRef<THREE.PointLight>(null)
  const pool = useRef<THREE.MeshBasicMaterial>(null)
  const glow = useMemo(() => glowTexture(), [])
  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    const k = 1 + Math.sin(t * 1.3) * 0.04 + Math.sin(t * 7.1) * Math.sin(t * 2.3) * 0.02
    if (halo.current) halo.current.scale.setScalar((night ? 2.6 : 1.3) * k)
    if (light.current) light.current.intensity = (night ? 16 : 2.5) * k
    if (pool.current) pool.current.opacity = (night ? 0.75 : 0.2) * k
  })
  return (
    <Pop position={[-2.3, 0.07, -0.8]} delay={1.2}>
      <mesh castShadow>
        <cylinderGeometry args={[0.3, 0.3, 0.06, 24]} />
        <meshPhysicalMaterial color="#2d3436" roughness={0.35} metalness={0.6} clearcoat={0.6} />
      </mesh>
      <mesh position={[0, 0.7, 0]} castShadow>
        <cylinderGeometry args={[0.03, 0.03, 1.4, 8]} />
        <meshPhysicalMaterial color="#2d3436" roughness={0.35} metalness={0.6} clearcoat={0.6} />
      </mesh>
      <mesh position={[0.15, 1.4, 0]} rotation={[0, 0, -0.5]}>
        <coneGeometry args={[0.3, 0.4, 28, 1, true]} />
        <meshStandardMaterial color="#ffd166" side={2} emissive="#ffb703" emissiveIntensity={night ? 1.1 : 0.6} roughness={0.6} />
      </mesh>
      {/* the bulb */}
      <mesh position={[0.2, 1.3, 0]}>
        <sphereGeometry args={[0.08, 16, 16]} />
        <meshBasicMaterial color="#fff6d8" toneMapped={false} />
      </mesh>
      <sprite ref={halo} position={[0.2, 1.3, 0.02]}>
        <spriteMaterial map={glow} color="#ffd9a0" transparent depthWrite={false} blending={THREE.AdditiveBlending} opacity={night ? 0.95 : 0.5} toneMapped={false} />
      </sprite>
      <pointLight ref={light} position={[0.25, 1.25, 0.15]} intensity={night ? 16 : 2.5} color="#ffd9a0" distance={night ? 9 : 5} decay={1.6} />
      {/* pool of warm light on the desk */}
      <mesh position={[0.5, 0.025, 0.1]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[1.5, 40]} />
        <meshBasicMaterial ref={pool} map={glow} color="#ffcf8a" transparent opacity={0.7} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
      </mesh>
    </Pop>
  )
}

function DeskTop() {
  const wood = useMemo(() => woodTextures(), [])
  const weave = useMemo(() => weaveTextures(), [])
  return (
    <Pop delay={0.1}>
      <RoundedBox args={[11, 0.16, 4.6]} radius={0.07} receiveShadow castShadow>
        <meshPhysicalMaterial color="#ffffff" map={wood.map} bumpMap={wood.bump} bumpScale={1.2} roughness={0.5} clearcoat={0.3} clearcoatRoughness={0.35} />
      </RoundedBox>
      {[[-5, -2], [5, -2], [-5, 2], [5, 2]].map(([x, z]) => (
        <mesh key={`${x}${z}`} position={[x, -0.75, z]} castShadow>
          <cylinderGeometry args={[0.1, 0.07, 1.4, 12]} />
          <meshStandardMaterial color="#c99a73" roughness={0.6} />
        </mesh>
      ))}
      <mesh position={[0.2, 0.075, 1.0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <circleGeometry args={[1.9, 64]} />
        <meshStandardMaterial color="#ffc2dc" map={weave.map} bumpMap={weave.bump} bumpScale={1.5} roughness={1} />
      </mesh>
    </Pop>
  )
}

export default function Desk({ onOpen, night, greeting, party = false }: { onOpen: () => void; night: boolean; greeting: string; party?: boolean }) {
  useEffect(() => {
    if (!party) return
    const id = setInterval(() => burst([(Math.random() - 0.5) * 6, 1.4 + Math.random() * 1.4, (Math.random() - 0.5) * 2.5]), 2600)
    return () => clearInterval(id)
  }, [party])
  return (
    <>
      <Environment key={night ? 'n' : 'd'} resolution={256} frames={1}>
        <Lightformer form="rect" intensity={night ? 0.8 : 2.5} position={[0, 5, 3]} scale={[10, 3, 1]} color={night ? '#8f9cff' : '#fff0f5'} />
        <Lightformer form="rect" intensity={1.6} position={[-5, 2, -2]} scale={[4, 6, 1]} color="#cdb8ff" rotation-y={Math.PI / 2} />
        <Lightformer form="ring" intensity={1.2} position={[4, 3, -3]} scale={3} color="#ffd9a0" />
      </Environment>
      <hemisphereLight args={[night ? '#8ea0ff' : '#ffffff', night ? '#2a1f55' : '#ffd9ec', night ? 0.35 : 0.5]} />
      <directionalLight position={[5, 3, -4]} intensity={night ? 0.5 : 0.6} color={night ? '#c0b0ff' : '#ffe9f5'} />
      <ambientLight intensity={night ? 0.18 : 0.35} color={night ? '#7480d8' : '#ffffff'} />
      <directionalLight
        position={night ? [-4, 6, 3] : [4, 6, 3]}
        color={night ? '#a9b8ff' : '#ffffff'}
        intensity={night ? 0.8 : 1.8}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-7}
        shadow-camera-right={7}
        shadow-camera-top={6}
        shadow-camera-bottom={-6}
        shadow-camera-near={0.5}
        shadow-camera-far={20}
        shadow-bias={-0.0005}
        shadow-radius={4}
      />
      <Sky night={night} />
      <Stars />
      <Window night={night} />
      {party && <Bunting />}
      {!night && (
        <Pop position={[1.4, -1.2, -7.6]} delay={0.4}>
          <Rainbow />
        </Pop>
      )}
      <group>
        <group>
          <DeskTop />
          <Books />
          <Laptop onOpen={onOpen} night={night} greeting={greeting} />
          <Mug />
          <Plant />
          <Lamp night={night} />
          <Critters />
          <Hearts />
          <Confetti />
          <Balloons />
        </group>
      </group>
      <ContactShadows position={[0, -1.4, 0]} opacity={0.35} scale={16} blur={2.5} />
    </>
  )
}
