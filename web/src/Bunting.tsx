import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { gust } from './Window'

const TEXT = 'HAPPY BIRTHDAY'
export const COLORS = ['#ff7aa2', '#ffd166', '#74c0fc', '#69db7c', '#da77f2', '#ff9f6b']

export function flagTexture(letter: string, color: string) {
  const c = document.createElement('canvas')
  c.width = 128
  c.height = 150
  const g = c.getContext('2d')!
  g.fillStyle = color
  g.beginPath()
  g.moveTo(6, 4)
  g.lineTo(122, 4)
  g.lineTo(64, 144)
  g.closePath()
  g.fill()
  g.strokeStyle = 'rgba(255,255,255,0.55)'
  g.lineWidth = 4
  g.stroke()
  g.fillStyle = '#ffffff'
  g.font = 'bold 66px system-ui, sans-serif'
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.shadowColor = 'rgba(0,0,0,0.25)'
  g.shadowBlur = 4
  g.fillText(letter, 64, 52)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  return t
}

/** String of "HAPPY BIRTHDAY" pennants across the top of the window; flutters in the wind. */
export default function Bunting() {
  const letters = TEXT.split('')
  const flags = useMemo(() => {
    let k = 0
    return letters.map((ch, i) => {
      const u = i / (letters.length - 1)
      const x = -3.7 + u * 7.4
      const y = 3.0 - 0.55 * (1 - Math.pow(u * 2 - 1, 2))
      return { ch, x, y, tex: ch === ' ' ? null : flagTexture(ch, COLORS[k++ % COLORS.length]) }
    })
  }, [])
  const refs = useRef<(THREE.Mesh | null)[]>([])
  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    const w = gust(t)
    refs.current.forEach((m, i) => {
      if (!m) return
      m.rotation.z = Math.sin(t * 2.2 + i * 0.7) * 0.1 * w
      m.rotation.y = Math.sin(t * 1.6 + i) * 0.18 * w
    })
  })
  const line = useMemo(() => {
    const pts = flags.map((f) => new THREE.Vector3(f.x, f.y + 0.1, 0))
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(-3.9, 3.02, 0), ...pts, new THREE.Vector3(3.9, 3.02, 0)]), 80, 0.01, 6)
  }, [flags])
  return (
    <group position={[0, 0, -2.55]}>
      <mesh geometry={line}>
        <meshStandardMaterial color="#fff4fa" roughness={0.6} />
      </mesh>
      {flags.map((f, i) =>
        f.tex ? (
          <mesh key={i} ref={(el) => { refs.current[i] = el }} position={[f.x, f.y - 0.18, 0]} castShadow>
            <planeGeometry args={[0.42, 0.49]} />
            <meshStandardMaterial map={f.tex} transparent alphaTest={0.3} side={THREE.DoubleSide} roughness={0.8} emissive="#ffffff" emissiveMap={f.tex} emissiveIntensity={0.25} />
          </mesh>
        ) : null,
      )}
    </group>
  )
}
