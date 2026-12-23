import { Float, RoundedBox, ContactShadows } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import type { Group } from 'three'
import Critters from './Critters'
import { Hearts, Stars, Sky } from './Extras'

const bookColors = ['#ff7aa2', '#7aa2ff', '#ffd166', '#6ee7b7']

function Books() {
  return (
    <group position={[-1.5, 0.12, 0.2]}>
      {bookColors.map((c, i) => (
        <RoundedBox
          key={c}
          args={[1.2 - i * 0.05, 0.2, 0.85]}
          radius={0.04}
          position={[i % 2 ? 0.05 : -0.05, i * 0.21, 0]}
          rotation={[0, (i - 1.5) * 0.12, 0]}
        >
          <meshStandardMaterial color={c} />
        </RoundedBox>
      ))}
    </group>
  )
}

function Laptop() {
  return (
    <group position={[0.4, 0.07, -0.1]} rotation={[0, -0.25, 0]}>
      <RoundedBox args={[1.7, 0.1, 1.1]} radius={0.04}>
        <meshStandardMaterial color="#cfd6e4" />
      </RoundedBox>
      <group position={[0, 0.05, -0.55]} rotation={[-0.25, 0, 0]}>
        <RoundedBox args={[1.7, 1.1, 0.07]} radius={0.04} position={[0, 0.55, 0]}>
          <meshStandardMaterial color="#cfd6e4" />
        </RoundedBox>
        <mesh position={[0, 0.55, 0.04]}>
          <planeGeometry args={[1.5, 0.92]} />
          <meshBasicMaterial color="#6c5ce7" />
        </mesh>
        <mesh position={[-0.25, 0.68, 0.05]}>
          <circleGeometry args={[0.07, 16]} />
          <meshBasicMaterial color="#ffffff" />
        </mesh>
        <mesh position={[0.25, 0.68, 0.05]}>
          <circleGeometry args={[0.07, 16]} />
          <meshBasicMaterial color="#ffffff" />
        </mesh>
        <mesh position={[0, 0.5, 0.05]} rotation={[0, 0, Math.PI]}>
          <torusGeometry args={[0.2, 0.025, 8, 24, Math.PI]} />
          <meshBasicMaterial color="#ffffff" />
        </mesh>
        <mesh position={[-0.42, 0.52, 0.05]}>
          <circleGeometry args={[0.07, 16]} />
          <meshBasicMaterial color="#ff9ecb" />
        </mesh>
        <mesh position={[0.42, 0.52, 0.05]}>
          <circleGeometry args={[0.07, 16]} />
          <meshBasicMaterial color="#ff9ecb" />
        </mesh>
      </group>
    </group>
  )
}

function Mug() {
  const steam = useRef<Group>(null)
  useFrame(({ clock }) => {
    if (steam.current) {
      steam.current.position.y = 0.55 + Math.sin(clock.elapsedTime * 2) * 0.05
      steam.current.scale.setScalar(0.9 + Math.sin(clock.elapsedTime * 3) * 0.1)
    }
  })
  return (
    <group position={[1.9, 0.07, 0.6]}>
      <mesh position={[0, 0.2, 0]}>
        <cylinderGeometry args={[0.2, 0.18, 0.4, 24]} />
        <meshStandardMaterial color="#ffffff" />
      </mesh>
      <mesh position={[0, 0.38, 0]}>
        <cylinderGeometry args={[0.17, 0.17, 0.02, 24]} />
        <meshStandardMaterial color="#6f4e37" />
      </mesh>
      <mesh position={[0.23, 0.2, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.1, 0.03, 8, 16]} />
        <meshStandardMaterial color="#ffffff" />
      </mesh>
      <group ref={steam} position={[0, 0.55, 0]}>
        <mesh>
          <sphereGeometry args={[0.07, 12, 12]} />
          <meshStandardMaterial color="#ffffff" transparent opacity={0.5} />
        </mesh>
      </group>
    </group>
  )
}

function Plant() {
  return (
    <group position={[2.1, 0.07, -0.7]}>
      <mesh position={[0, 0.2, 0]}>
        <cylinderGeometry args={[0.25, 0.18, 0.4, 16]} />
        <meshStandardMaterial color="#ff9f6b" />
      </mesh>
      {[0, 1, 2, 3, 4].map((i) => (
        <mesh key={i} position={[Math.sin(i * 1.3) * 0.15, 0.6 + (i % 2) * 0.1, Math.cos(i * 1.3) * 0.15]}>
          <sphereGeometry args={[0.18, 12, 12]} />
          <meshStandardMaterial color="#4cc38a" />
        </mesh>
      ))}
    </group>
  )
}

function Lamp() {
  return (
    <group position={[-2.3, 0.07, -0.8]}>
      <mesh>
        <cylinderGeometry args={[0.3, 0.3, 0.06, 20]} />
        <meshStandardMaterial color="#2d3436" />
      </mesh>
      <mesh position={[0, 0.7, 0]}>
        <cylinderGeometry args={[0.03, 0.03, 1.4, 8]} />
        <meshStandardMaterial color="#2d3436" />
      </mesh>
      <mesh position={[0.15, 1.4, 0]} rotation={[0, 0, -0.5]}>
        <coneGeometry args={[0.3, 0.4, 20, 1, true]} />
        <meshStandardMaterial color="#ffd166" side={2} emissive="#ffb703" emissiveIntensity={0.6} />
      </mesh>
      <pointLight position={[0.2, 1.3, 0.1]} intensity={2} color="#ffd9a0" distance={5} />
    </group>
  )
}

export default function Desk({ mouse }: { mouse: React.MutableRefObject<[number, number]> }) {
  const group = useRef<Group>(null)
  useFrame(() => {
    if (!group.current) return
    const [mx, my] = mouse.current
    group.current.rotation.y += (-0.5 + mx * 0.4 - group.current.rotation.y) * 0.05
    group.current.rotation.x += (my * 0.15 - group.current.rotation.x) * 0.05
  })
  return (
    <>
      <ambientLight intensity={0.8} />
      <directionalLight position={[4, 6, 3]} intensity={1.6} />
      <Sky />
      <Stars />
      <group ref={group}>
        <Float speed={1.5} rotationIntensity={0.1} floatIntensity={0.4}>
          <RoundedBox args={[6, 0.14, 3]} radius={0.06}>
            <meshStandardMaterial color="#e8b894" />
          </RoundedBox>
          <mesh position={[0.2, 0.075, 1.0]} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[1.9, 48]} />
            <meshStandardMaterial color="#ffc2dc" />
          </mesh>
          <Books />
          <Laptop />
          <Mug />
          <Plant />
          <Lamp />
          <Critters />
          <Hearts />
        </Float>
      </group>
      <ContactShadows position={[0, -1.4, 0]} opacity={0.3} scale={10} blur={2.5} />
    </>
  )
}
