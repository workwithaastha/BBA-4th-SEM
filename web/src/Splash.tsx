import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { MeshDistortMaterial, Sparkles } from '@react-three/drei'
import { useRef } from 'react'
import type { Group, Mesh } from 'three'
import { GooButton } from './Goo'

const orbiters = [
  { c: '#7aa2ff', r: 2.6, s: 0.5, o: 0, size: 0.46, y: 0.6 },
  { c: '#ffd166', r: 3.0, s: 0.38, o: 1.3, size: 0.36, y: 1.0 },
  { c: '#6ee7b7', r: 2.4, s: 0.62, o: 2.6, size: 0.3, y: 0.8 },
  { c: '#b8a9ff', r: 3.2, s: 0.3, o: 3.9, size: 0.5, y: 0.5 },
  { c: '#ff9f6b', r: 2.8, s: 0.45, o: 5.1, size: 0.28, y: 1.1 },
  { c: '#ffffff', r: 2.2, s: 0.7, o: 0.7, size: 0.2, y: 0.9 },
]

function Orbiter({ c, r, s, o, size, y }: (typeof orbiters)[number]) {
  const m = useRef<Mesh>(null)
  useFrame(({ clock }) => {
    if (!m.current) return
    const t = clock.elapsedTime * s + o
    m.current.position.set(Math.cos(t) * r, Math.sin(t * 1.7) * y, Math.sin(t) * r * 0.5)
  })
  return (
    <mesh ref={m}>
      <sphereGeometry args={[size, 28, 28]} />
      <MeshDistortMaterial color={c} distort={0.45} speed={3} roughness={0.2} />
    </mesh>
  )
}

function GooWorld({ mouse, night }: { mouse: React.MutableRefObject<[number, number]>; night: boolean }) {
  const g = useRef<Group>(null)
  const { size } = useThree()
  const fit = Math.min(1, 0.69 * (size.width / size.height))
  useFrame(({ clock }) => {
    if (!g.current) return
    const [mx, my] = mouse.current
    g.current.position.x += (mx * 0.7 - g.current.position.x) * 0.05
    g.current.position.y += (-my * 0.45 - g.current.position.y) * 0.05
    g.current.rotation.y = Math.sin(clock.elapsedTime * 0.4) * 0.3
  })
  return (
    <>
      <ambientLight intensity={night ? 0.4 : 0.8} />
      <directionalLight position={[4, 5, 5]} intensity={night ? 1.3 : 2.2} color={night ? '#b9c4ff' : '#ffffff'} />
      <pointLight position={[-4, -2, 3]} intensity={30} color="#ff9ecb" />
      <group ref={g} scale={fit}>
        <mesh>
          <sphereGeometry args={[1.5, 96, 96]} />
          <MeshDistortMaterial color="#ff6fa5" distort={0.42} speed={2} roughness={0.15} />
        </mesh>
        {orbiters.map((o) => (
          <Orbiter key={o.c} {...o} />
        ))}
      </group>
      <Sparkles count={40} scale={[9, 5, 3]} size={6} speed={0.5} color={night ? '#fff2a8' : '#ffffff'} />
    </>
  )
}

export default function Splash({ onStart, disabled, night }: { onStart: () => void; disabled: boolean; night: boolean }) {
  const mouse = useRef<[number, number]>([0, 0])
  return (
    <main
      className="splash"
      onPointerMove={(e) => {
        mouse.current = [(e.clientX / window.innerWidth) * 2 - 1, (e.clientY / window.innerHeight) * 2 - 1]
      }}
    >
      <Canvas camera={{ fov: 40, position: [0, 0, 7] }} dpr={[1, 1.5]}>
        <GooWorld mouse={mouse} night={night} />
      </Canvas>
      <div className="start">
        <GooButton onClick={onStart} disabled={disabled}>
          Click to start
        </GooButton>
      </div>
    </main>
  )
}
