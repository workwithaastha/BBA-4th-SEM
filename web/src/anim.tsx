import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import type { ReactNode } from 'react'
import type { Group } from 'three'

export type V3 = [number, number, number]

export const easeOutCubic = (x: number) => 1 - Math.pow(1 - x, 3)

/** Spring-like pop-in (ease out back). 0 before delay, settles at 1. */
export function popCurve(t: number, delay: number, dur = 0.8) {
  const x = Math.min(Math.max((t - delay) / dur, 0), 1)
  if (x === 0) return 0
  const c1 = 1.70158
  const c3 = c1 + 1
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2)
}

/** Group that pops in (scales up with overshoot) around its own position. */
export function Pop({ delay = 0, position, rotation, children }: { delay?: number; position?: V3; rotation?: V3; children: ReactNode }) {
  const g = useRef<Group>(null)
  useFrame(({ clock }) => {
    if (g.current) g.current.scale.setScalar(Math.max(popCurve(clock.elapsedTime, delay), 0.0001))
  })
  return (
    <group ref={g} position={position} rotation={rotation} scale={0.0001}>
      {children}
    </group>
  )
}
