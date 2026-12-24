import { Html } from '@react-three/drei'
import { useFrame, useThree } from '@react-three/fiber'
import type { ThreeEvent } from '@react-three/fiber'
import { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { Color, Plane, Raycaster, SphereGeometry, Vector2, Vector3 } from 'three'
import type { MeshBasicMaterial } from 'three'
import type { Group, Mesh } from 'three'
import { popCurve } from './anim'
import { babble, petSfx, preloadPetSounds, sfx } from './audio'
import type { V3 } from './anim'
import { burst } from './Extras'
import { dance, dancePose, mixPose } from './dance'
import { useLite } from './perf'
import { isSpecial, partyBus, SPECIAL_LINES } from './special'
import { blobTexture, fuzzTextures } from './textures'

// ---------- helpers
type Pose = { x?: number; y?: number; z?: number; rx?: number; ry?: number; rz?: number; sx?: number; sy?: number; sz?: number }
type PoseFn = (T: number, tp: number) => Pose

/** Progress 0..1 while T is inside [a,b) of a repeating cycle, else -1. Used to build looping "clips". */
const sg = (T: number, cycle: number, a: number, b: number) => {
  const m = T % cycle
  return m >= a && m < b ? (m - a) / (b - a) : -1
}
const bump = (k: number) => Math.sin(Math.min(Math.max(k, 0), 1) * Math.PI)
const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(Math.max((x - a) / (b - a), 0), 1)
  return t * t * (3 - 2 * t)
}

/** Seconds-timestamp of the last tap, shared with a pet's arms/head so they can cheer. */
const TapCtx = createContext<{ current: number }>({ current: -99 })

const GEO = new SphereGeometry(1, 28, 28)
const GEO_LO = new SphereGeometry(1, 14, 14)

/** Plush ball: soft sheen + fuzzy bump, and two thin cut-out "hair" shells on bigger parts so edges look furry. */
function Ball({ p, r, c, s = [1, 1, 1], glossy = false }: { p: V3; r: number; c: string; s?: V3; glossy?: boolean }) {
  const lite = useLite()
  const fuzzy = !glossy && r >= 0.055
  const tip = useMemo(() => new Color(c).offsetHSL(0, 0, 0.05), [c])
  const F = fuzzy ? fuzzTextures() : null
  return (
    <group position={p} scale={[s[0] * r, s[1] * r, s[2] * r]}>
      <mesh geometry={GEO} castShadow={!lite}>
        {glossy ? (
          <meshPhysicalMaterial color={c} roughness={0.12} clearcoat={1} clearcoatRoughness={0.08} />
        ) : (
          lite ? <meshStandardMaterial color={c} roughness={0.95} bumpMap={F?.bump ?? null} bumpScale={F ? 2 : 0} /> : <meshPhysicalMaterial color={c} roughness={0.92} sheen={1} sheenRoughness={0.45} sheenColor="#ffffff" bumpMap={F?.bump ?? null} bumpScale={F ? 2 : 0} />
        )}
      </mesh>
      {F && (
        <>
          <mesh geometry={GEO_LO} scale={1.035}>
            <meshStandardMaterial color={c} roughness={1} alphaMap={F.a1} alphaTest={0.5} />
          </mesh>
          {!lite && (
            <mesh geometry={GEO_LO} scale={1.07}>
              <meshStandardMaterial color={tip} roughness={1} alphaMap={F.a2} alphaTest={0.5} />
            </mesh>
          )}
        </>
      )}
    </group>
  )
}

function Eyes({ y, z, x = 0.1, r = 0.04, off = 0 }: { y: number; z: number; x?: number; r?: number; off?: number }) {
  const g = useRef<Group>(null)
  useFrame(({ clock }) => {
    if (!g.current) return
    const blink = (clock.elapsedTime + off) % 3.6 > 3.45 ? 0.1 : 1
    g.current.scale.y += (blink - g.current.scale.y) * 0.5
  })
  return (
    <group ref={g} position={[0, y, z]}>
      <Ball glossy p={[-x, 0, 0]} r={r} c="#22223b" />
      <Ball glossy p={[x, 0, 0]} r={r} c="#22223b" />
      <Ball glossy p={[-x + r * 0.35, r * 0.4, r * 0.6]} r={r * 0.35} c="#ffffff" />
      <Ball glossy p={[x + r * 0.35, r * 0.4, r * 0.6]} r={r * 0.35} c="#ffffff" />
    </group>
  )
}

/** Arm pivoting at the shoulder. Waves/flaps on its own, and both arms cheer when the pet is tapped. */
function Arm({ p, side, c, r = 0.08, len = 1.7, mode = 'rest', off = 0 }: { p: V3; side: 1 | -1; c: string; r?: number; len?: number; mode?: 'rest' | 'wave' | 'flap'; off?: number }) {
  const g = useRef<Group>(null)
  const tap = useContext(TapCtx)
  useFrame(({ clock }) => {
    if (!g.current) return
    const t = clock.elapsedTime
    let a = 0.28 + Math.sin(t * 2 + off) * 0.05
    if (mode === 'wave' && (t + off) % 7 < 2.2) a = 2.3 + Math.sin(t * 9) * 0.35
    if (mode === 'flap') a = 0.35 + (Math.sin(t * 7 + off) * 0.5 + 0.5) * 0.7
    if (t - tap.current < 1.4) a = 2.5 + Math.sin(t * 14) * 0.3
    g.current.rotation.z = side * a
  })
  return (
    <group ref={g} position={p}>
      <Ball p={[0, -r * len * 0.9, 0]} r={r} c={c} s={[0.7, len, 0.7]} />
    </group>
  )
}

function NameTag({ name, y, delay }: { name: string; y: number; delay: number }) {
  return (
    <Html position={[0, y, 0]} center zIndexRange={[5, 0]} style={{ pointerEvents: 'none' }}>
      <div className="pet-tag" style={{ ['--d' as string]: `${delay}s` }}>
        <i className="tag-dot" /> {name}
      </div>
    </Html>
  )
}

/** Cute things each friend says (in order) when tapped: a speech bubble plus a squeaky voice. */
type Voice = { lines: string[]; pitch: number; rate: number }
const VOICES: Record<string, Voice> = {
  Mochi: { pitch: 1.9, rate: 1.1, lines: ['Hi Astha! How was your day?', 'Did you eat yet? Mochi is worried!', 'Binky binky! Come study with me!', 'You are my favourite human'] },
  Honey: { pitch: 0.95, rate: 0.85, lines: ['Come here, big hug?', 'Did you drink water today, love?', 'Tell Honey one good thing from your day', 'Honey is so proud of you'] },
  Pebble: { pitch: 1.5, rate: 1.25, lines: ['Waddle waddle! How are you feeling?', 'Did anyone make you smile today?', 'One more unit? Pwease?', 'Pebble ran all day just for you!'] },
  Rexy: { pitch: 0.55, rate: 0.8, lines: ['Rawr! That means I love you', 'Rexy has tiny arms but a huge heart. How was your day?', 'Did you rest your eyes today?', 'Exams? Rexy will roar them away!'] },
  Bao: { pitch: 1.25, rate: 0.9, lines: ['Bao loves bamboo... and you!', 'Did you take a nap today? Pandas nap a lot', 'Come cuddle, how was your day?', 'I rolled all day just to see you smile'] },
  Biscuit: { pitch: 1.7, rate: 1.0, lines: ['Meow~ did you miss me?', 'Purr... tell Biscuit about your day', 'Treat time? Break time? Cuddle time?', 'You are the best human, meow'] },
  Petal: { pitch: 2, rate: 1.35, lines: ['Flutter flutter! Did you smile today?', 'You make my wings so happy', 'How was your day, sweetie?'] },
  Misty: { pitch: 1.75, rate: 0.95, lines: ['How was class today, Astha?', 'Go slow, you have got this', 'Did you eat something yummy today?'] },
  Sunny: { pitch: 2, rate: 1.15, lines: ['Sunshine day or rainy day? Tell me!', 'Take a little break, sweetie', 'I am always here for you'] },
}

function useTalk(name: string) {
  const [line, setLine] = useState<string | null>(null)
  const n = useRef(0)
  const timer = useRef<number>(0)
  useEffect(() => () => window.clearTimeout(timer.current), [])
  const say = (silent = false) => {
    const v = VOICES[name]
    const pool = isSpecial() ? SPECIAL_LINES[name] ?? v.lines : v.lines
    const text = pool[n.current++ % pool.length]
    setLine(text)
    if (!silent) babble(name, text)
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setLine(null), 4800)
  }
  return [line, say] as const
}

function Bubble({ text, y }: { text: string | null; y: number }) {
  if (!text) return null
  return (
    <Html position={[0, y, 0]} center zIndexRange={[20, 10]} style={{ pointerEvents: 'none' }}>
      <div className="pet-say" key={text}>{text}</div>
    </Html>
  )
}

/** True on the special day: pets wear party hats and hold balloons. */
export const PartyCtx = createContext(false)

const HAT_COLORS = ['#ff7aa2', '#74c0fc', '#ffd43b', '#69db7c', '#da77f2', '#ff9f6b']
const BALLOON_COLORS = ['#ff5c8a', '#4dabf7', '#ffd43b', '#51cf66', '#cc5de8', '#ff922b']

/** Striped party hat with a bobbing pom-pom. */
function PartyHat({ p, c, tilt = 0.15 }: { p: V3; c: string; tilt?: number }) {
  const pom = useRef<Group>(null)
  useFrame(({ clock }) => {
    if (pom.current) pom.current.position.y = 0.285 + Math.abs(Math.sin(clock.elapsedTime * 4)) * 0.02
  })
  return (
    <group position={p} rotation={[0.2, 0, tilt]}>
      <mesh position={[0, 0.13, 0]} castShadow>
        <coneGeometry args={[0.11, 0.27, 16]} />
        <meshPhysicalMaterial color={c} roughness={0.4} clearcoat={0.5} />
      </mesh>
      {[0.05, 0.12, 0.19].map((y, i) => (
        <mesh key={y} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.1 - i * 0.03, 0.009, 6, 20]} />
          <meshStandardMaterial color="#ffffff" roughness={0.4} />
        </mesh>
      ))}
      <mesh position={[0, 0.005, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.112, 0.012, 8, 24]} />
        <meshStandardMaterial color="#ffffff" roughness={0.5} />
      </mesh>
      <group ref={pom}>
        <Ball glossy p={[0, 0, 0]} r={0.04} c="#fff3b0" />
      </group>
    </group>
  )
}

/** A balloon on a string that the pet holds; it pops (and comes back) when the pet is tapped. */
function HeldBalloon({ color, tap }: { color: string; tap: { current: number } }) {
  const g = useRef<Group>(null)
  useFrame(({ clock }) => {
    if (!g.current) return
    const t = clock.elapsedTime
    g.current.rotation.z = -0.15 + Math.sin(t * 1.4 + color.length) * 0.07
    g.current.visible = t - tap.current > 3 || tap.current < 0
  })
  return (
    <group ref={g} position={[0.24, 0.42, 0.08]}>
      <mesh position={[0.05, 0.4, 0]} rotation={[0, 0, -0.12]}>
        <cylinderGeometry args={[0.004, 0.004, 0.8, 4]} />
        <meshBasicMaterial color="#ffffff" />
      </mesh>
      <mesh position={[0.1, 0.98, 0]} scale={[1, 1.2, 1]} castShadow>
        <sphereGeometry args={[0.17, 24, 24]} />
        <meshPhysicalMaterial color={color} roughness={0.12} clearcoat={1} clearcoatRoughness={0.08} />
      </mesh>
      <mesh position={[0.1, 0.77, 0]} rotation={[Math.PI, 0, 0]}>
        <coneGeometry args={[0.03, 0.04, 6]} />
        <meshPhysicalMaterial color={color} roughness={0.3} />
      </mesh>
    </group>
  )
}

/** Where a pet may be dragged to: the visible part of the desk top. */
const BOUNDS = { x: 3.5, zMin: -1.7, zMax: 2.0 }
const clamp = (v: number, a: number, b: number) => Math.min(Math.max(v, a), b)
const _plane = new Plane(new Vector3(0, 1, 0), 0)
const _ray = new Raycaster()
const _ndc = new Vector2()
const _hit = new Vector3()

/** Pets keep their personal space: whoever is moving (running, hopping about, being dragged) nudges the others aside. */
type Body = { bx: number; bz: number; px: number; pz: number; speed: number; last: number; pushX: number; pushZ: number; init: boolean }
const BODIES = new Set<Body>()
const PERSONAL = 0.88
const isMoving = (b: Body) => b.speed > 0.25
const beats = (a: Body, b: Body) => (isMoving(a) !== isMoving(b) ? isMoving(a) : isMoving(a) ? a.speed > b.speed : a.last > b.last)

/** Each pet runs its own looping routine (pose), its own trick when tapped, and can be dragged around the desk. */
function Pet({ children, position, pose, intro, name, tagY, sound, hat, look = 0 }: { children: ReactNode; position: V3; pose: PoseFn; intro: number; name: string; tagY: number; sound: () => void; hat?: V3; look?: number }) {
  const party = useContext(PartyCtx)
  const g = useRef<Group>(null)
  const tapAt = useRef(-99)
  const dropAt = useRef(-99)
  const off = useRef({ x: 0, z: 0 })
  const lift = useRef(0)
  const dragging = useRef(false)
  const blob = useRef<Group>(null)
  const blobMat = useRef<MeshBasicMaterial>(null)
  const clock = useThree((s) => s.clock)
  const camera = useThree((s) => s.camera)
  const gl = useThree((s) => s.gl)
  const [line, say] = useTalk(name)
  const mix = useRef(0)
  const body = useRef<Body>({ bx: 0, bz: 0, px: 0, pz: 0, speed: 0, last: -99, pushX: 0, pushZ: 0, init: false })
  useEffect(() => {
    const b = body.current
    BODIES.add(b)
    return () => { BODIES.delete(b) }
  }, [])

  // everyone cheers when the cake is blown out
  useEffect(() => {
    const on = () => window.setTimeout(() => { tapAt.current = clock.elapsedTime; say(true) }, Math.random() * 500)
    partyBus.addEventListener('cheer', on)
    return () => partyBus.removeEventListener('cheer', on)
  }, [])

  useFrame(({ clock: c }, rawDt) => {
    if (!g.current) return
    const T = c.elapsedTime
    const dt = Math.min(rawDt, 0.05)
    const s = Math.max(popCurve(T, intro), 0.0001)
    if (dance.on && dance.t0 === null) dance.t0 = T
    mix.current += ((dance.on ? 1 : 0) - mix.current) * Math.min(1, dt * 5)
    const p0 = pose(T, T - tapAt.current)
    const p = mix.current > 0.01 ? mixPose(p0, dancePose(T - (dance.t0 ?? T), look), mix.current) : p0
    lift.current += ((dragging.current ? 0.5 : 0) - lift.current) * 0.25
    const drop = T - dropAt.current
    const squish = drop < 0.5 ? Math.sin(drop * Math.PI * 6) * 0.18 * (1 - drop * 2) : 0
    const wiggle = dragging.current ? Math.sin(T * 12) * 0.14 : 0
    // where I want to be, then step aside for anyone moving into my space
    const b = body.current
    const bx = position[0] + off.current.x + (p.x ?? 0)
    const bz = position[2] + off.current.z + (p.z ?? 0)
    if (!b.init) { b.px = bx; b.pz = bz; b.init = true }
    if (dt > 0) b.speed += (Math.hypot(bx - b.px, bz - b.pz) / dt - b.speed) * 0.3
    b.px = bx; b.pz = bz; b.bx = bx; b.bz = bz
    if (mix.current > 0.01) b.speed = 0 // dancers keep their own spot, nobody gets shoved
    if (isMoving(b) || dragging.current) b.last = T
    let tx = 0
    let tz = 0
    for (const o of BODIES) {
      if (o === b) continue
      const dx = bx - o.bx
      const dz = bz - o.bz
      const d = Math.hypot(dx, dz)
      if (d >= PERSONAL || !beats(o, b)) continue
      // sidestep mostly in depth (toward the side with room) instead of shoving along the mover's path
      let sz = dz >= 0 ? 1 : -1
      if (sz > 0 && bz > BOUNDS.zMax - 0.35) sz = -1
      else if (sz < 0 && bz < BOUNDS.zMin + 0.35) sz = 1
      let vx = dx * 0.45
      let vz = sz * Math.max(Math.abs(dz), 0.6 * Math.max(d, 0.01))
      const l = Math.hypot(vx, vz) || 1
      vx /= l
      vz /= l
      const amount = PERSONAL - d + 0.08
      tx += vx * amount
      tz += vz * amount
    }
    const k = Math.min(1, dt * 9)
    b.pushX += (tx - b.pushX) * k
    b.pushZ += (tz - b.pushZ) * k
    g.current.position.set(clamp(bx + b.pushX, -BOUNDS.x, BOUNDS.x), position[1] + lift.current + (p.y ?? 0), clamp(bz + b.pushZ, BOUNDS.zMin, BOUNDS.zMax))
    g.current.rotation.set(p.rx ?? 0, p.ry ?? 0, (p.rz ?? 0) + wiggle, 'YXZ')
    if (blob.current && blobMat.current) {
      const h = Math.max(g.current.position.y - position[1], 0)
      blob.current.position.set(g.current.position.x, position[1] + 0.014, g.current.position.z)
      blob.current.scale.setScalar(s * (1 + h * 0.35))
      blobMat.current.opacity = 0.85 * Math.max(1 - h * 0.9, 0.2)
    }
    g.current.scale.set(s * (p.sx ?? 1) * (1 + squish), s * (p.sy ?? 1) * (1 - squish), s * (p.sz ?? 1) * (1 + squish))
  })

  /** Point on the desk-top plane under the pointer. */
  const deskPoint = (cx: number, cy: number) => {
    const r = gl.domElement.getBoundingClientRect()
    _ndc.set(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1)
    _ray.setFromCamera(_ndc, camera)
    _plane.constant = -position[1]
    return _ray.ray.intersectPlane(_plane, _hit) ? _hit : null
  }

  const onDown = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation()
    const start = deskPoint(e.nativeEvent.clientX, e.nativeEvent.clientY)
    if (!start) return
    const grab = { x: start.x - position[0] - off.current.x, z: start.z - position[2] - off.current.z }
    const sx = e.nativeEvent.clientX
    const sy = e.nativeEvent.clientY
    let moved = false
    const move = (ev: PointerEvent) => {
      if (!moved && Math.hypot(ev.clientX - sx, ev.clientY - sy) > 6) {
        moved = true
        dragging.current = true
        sfx.tick()
        document.body.style.cursor = 'grabbing'
      }
      if (!moved) return
      const h = deskPoint(ev.clientX, ev.clientY)
      if (!h) return
      off.current.x = clamp(h.x - grab.x - position[0], -BOUNDS.x - position[0], BOUNDS.x - position[0])
      off.current.z = clamp(h.z - grab.z - position[2], BOUNDS.zMin - position[2], BOUNDS.zMax - position[2])
    }
    const up = () => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      window.removeEventListener('pointercancel', up)
      document.body.style.cursor = ''
      if (moved) {
        dragging.current = false
        dropAt.current = clock.elapsedTime
        sfx.pop()
        burst([position[0] + off.current.x, position[1] + 0.2, position[2] + off.current.z])
      } else {
        tapAt.current = clock.elapsedTime
        sound()
        say()
        burst([position[0] + off.current.x, position[1] + 0.9, position[2] + off.current.z])
      }
    }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
    window.addEventListener('pointercancel', up)
  }

  return (
    <TapCtx.Provider value={tapAt}>
      <group ref={blob} position={position} scale={0.0001}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} renderOrder={1} raycast={() => null}>
          <planeGeometry args={[1.1, 1.1]} />
          <meshBasicMaterial ref={blobMat} map={blobTexture()} transparent depthWrite={false} polygonOffset polygonOffsetFactor={-2} />
        </mesh>
      </group>
      <group
        ref={g}
        position={position}
        scale={0.0001}
        onPointerDown={onDown}
        onPointerOver={() => { if (!dragging.current) document.body.style.cursor = 'grab' }}
        onPointerOut={() => { if (!dragging.current) document.body.style.cursor = '' }}
      >
        {children}
        {party && hat && <PartyHat p={hat} c={HAT_COLORS[look % HAT_COLORS.length]} />}
        {party && <HeldBalloon color={BALLOON_COLORS[look % BALLOON_COLORS.length]} tap={tapAt} />}
        <NameTag name={name} y={tagY} delay={intro + 0.6} />
        <Bubble text={line} y={tagY + 0.55} />
      </group>
    </TapCtx.Provider>
  )
}

// ---------- Mochi the bunny: hop, look around, wiggle, nibble. Tap: backflip.
const bunnyPose: PoseFn = (T, tp) => {
  const p: Pose = {}
  let a = sg(T, 10, 0, 3.2)
  if (a >= 0) p.y = Math.abs(Math.sin(a * Math.PI * 4)) * 0.16
  a = sg(T, 10, 3.2, 5.2)
  if (a >= 0) p.ry = Math.sin(a * Math.PI * 2) * 0.7
  a = sg(T, 10, 5.2, 7.2)
  if (a >= 0) p.rz = Math.sin(a * Math.PI * 10) * 0.12
  a = sg(T, 10, 7.2, 9)
  if (a >= 0) p.rx = Math.abs(Math.sin(a * Math.PI * 6)) * 0.35
  if (tp < 1) {
    p.y = (p.y ?? 0) + bump(tp) * 1.0 + 0.1 * bump(tp)
    p.rx = -tp * Math.PI * 2
  }
  return p
}

function Bunny() {
  return (
    <Pet position={[-2.4, 0.07, 0.8]} pose={bunnyPose} intro={1.2} name="Mochi" tagY={1.45} sound={petSfx.mochi} hat={[0, 0.71, 0.07]} look={0}>
      <Ball p={[0, 0.22, 0]} r={0.22} c="#ffffff" s={[1, 0.95, 1]} />
      <Ball p={[0, 0.58, 0.02]} r={0.18} c="#ffffff" />
      <Ball p={[-0.08, 0.88, 0]} r={0.06} c="#ffffff" s={[0.7, 3, 0.5]} />
      <Ball p={[0.08, 0.88, 0]} r={0.06} c="#ffffff" s={[0.7, 3, 0.5]} />
      <Ball p={[-0.08, 0.88, 0.03]} r={0.035} c="#ffb3c6" s={[0.6, 2.8, 0.4]} />
      <Ball p={[0.08, 0.88, 0.03]} r={0.035} c="#ffb3c6" s={[0.6, 2.8, 0.4]} />
      <Eyes y={0.6} z={0.16} />
      <Ball glossy p={[0, 0.54, 0.18]} r={0.03} c="#ff7aa2" />
      <Ball p={[-0.1, 0.52, 0.15]} r={0.04} c="#ffb3c6" s={[1.4, 0.8, 0.5]} />
      <Ball p={[0.1, 0.52, 0.15]} r={0.04} c="#ffb3c6" s={[1.4, 0.8, 0.5]} />
      <Ball p={[0, 0.2, -0.22]} r={0.07} c="#ffe5ec" />
      <Arm p={[-0.2, 0.32, 0.1]} side={-1} c="#ffffff" r={0.055} len={1.8} />
      <Arm p={[0.2, 0.32, 0.1]} side={1} c="#ffffff" r={0.055} len={1.8} mode="wave" />
    </Pet>
  )
}

// ---------- Honey the teddy: sway dance, twirl, bow, wiggle. Tap: happy squish-bounce hug.
const teddyPose: PoseFn = (T, tp) => {
  const p: Pose = {}
  let a = sg(T, 12, 0, 4)
  if (a >= 0) {
    p.rz = Math.sin(a * Math.PI * 8) * 0.18
    p.y = Math.abs(Math.sin(a * Math.PI * 8)) * 0.05
    p.ry = Math.sin(a * Math.PI * 4) * 0.4
  }
  a = sg(T, 12, 4, 6)
  if (a >= 0) {
    p.ry = a * Math.PI * 2
    p.y = bump(a) * 0.2
  }
  a = sg(T, 12, 6, 8)
  if (a >= 0) p.rx = bump(a) * 0.5
  a = sg(T, 12, 8, 10)
  if (a >= 0) p.sy = 1 + Math.sin(a * Math.PI * 8) * 0.05
  if (tp < 1.4) {
    const k = tp / 1.4
    const env = 1 - k
    p.sy = 1 + Math.sin(k * Math.PI * 6) * 0.22 * env
    p.sx = 1 - Math.sin(k * Math.PI * 6) * 0.12 * env
    p.sz = p.sx
    p.y = Math.abs(Math.sin(k * Math.PI * 3)) * 0.3 * env
    p.ry = k * Math.PI * 2
  }
  return p
}

function Teddy() {
  const brown = '#c68b59'
  return (
    <Pet position={[-1.2, 0.07, 1.0]} pose={teddyPose} intro={1.5} name="Honey" tagY={1.3} sound={petSfx.honey} hat={[0, 0.84, 0.04]} look={1}>
      <Ball p={[0, 0.25, 0]} r={0.25} c={brown} s={[1, 1.05, 0.9]} />
      <Ball p={[0, 0.25, 0.18]} r={0.14} c="#f1d3b3" s={[1, 1.1, 0.5]} />
      <Ball p={[0, 0.66, 0]} r={0.21} c={brown} />
      <Ball p={[-0.17, 0.82, 0]} r={0.08} c={brown} />
      <Ball p={[0.17, 0.82, 0]} r={0.08} c={brown} />
      <Ball p={[-0.17, 0.82, 0.03]} r={0.04} c="#f1d3b3" />
      <Ball p={[0.17, 0.82, 0.03]} r={0.04} c="#f1d3b3" />
      <Ball p={[0, 0.6, 0.17]} r={0.09} c="#f1d3b3" s={[1.2, 0.9, 0.7]} />
      <Eyes y={0.7} z={0.18} x={0.08} off={1} />
      <Ball glossy p={[0, 0.63, 0.25]} r={0.03} c="#3d2b1f" />
      <Arm p={[-0.25, 0.4, 0.05]} side={-1} c={brown} r={0.09} len={1.6} />
      <Arm p={[0.25, 0.4, 0.05]} side={1} c={brown} r={0.09} len={1.6} mode="wave" off={2} />
      <Ball p={[-0.14, 0.03, 0.1]} r={0.1} c={brown} />
      <Ball p={[0.14, 0.03, 0.1]} r={0.1} c={brown} />
      <mesh position={[0, 0.46, 0.14]} rotation={[0, 0, Math.PI / 2]} castShadow>
        <coneGeometry args={[0.06, 0.1, 3]} />
        <meshStandardMaterial color="#ff4d6d" roughness={0.4} />
      </mesh>
    </Pet>
  )
}

// ---------- Pebble the penguin: waddle walk, flap-hop, spin, rest. Tap: sprint across the desk and back.
const penguinPose: PoseFn = (T, tp) => {
  const p: Pose = {}
  let a = sg(T, 11, 0, 5)
  if (a >= 0) {
    p.x = Math.sin(a * Math.PI * 2) * 0.5
    p.ry = Math.cos(a * Math.PI * 2) * 1.1
    p.rz = Math.sin(a * Math.PI * 10) * 0.2
    p.y = Math.abs(Math.sin(a * Math.PI * 10)) * 0.04
  }
  a = sg(T, 11, 5, 7)
  if (a >= 0) p.y = Math.abs(Math.sin(a * Math.PI * 4)) * 0.12
  a = sg(T, 11, 7, 9)
  if (a >= 0) p.ry = a * Math.PI * 4
  if (tp < 2.4) {
    // tap: Pebble sprints to the right, spins round, and runs back, flippers out, waddling fast
    const k = tp / 2.4
    const toTurn = smooth(0, 0.07, k) * (Math.PI / 2)
    const turn = smooth(0.44, 0.56, k) * Math.PI
    const back = smooth(0.93, 1, k) * (Math.PI / 2)
    p.x = 1.6 * Math.sin(k * Math.PI)
    p.ry = toTurn - turn + back
    p.rx = 0.3 * smooth(0, 0.07, k) * (1 - smooth(0.93, 1, k))
    p.rz = Math.sin(tp * 22) * 0.22
    p.y = Math.abs(Math.sin(tp * 11)) * 0.07
  }
  return p
}

function Penguin() {
  return (
    <Pet position={[0.3, 0.07, 1.15]} pose={penguinPose} intro={1.8} name="Pebble" tagY={1.15} sound={petSfx.pebble} hat={[0, 0.82, 0.02]} look={2}>
      <Ball p={[0, 0.28, 0]} r={0.28} c="#2b2d42" s={[1, 1.15, 0.9]} />
      <Ball p={[0, 0.25, 0.1]} r={0.2} c="#ffffff" s={[1, 1.1, 0.7]} />
      <Ball p={[0, 0.66, 0]} r={0.18} c="#2b2d42" />
      <Ball p={[0, 0.64, 0.1]} r={0.12} c="#ffffff" s={[1.1, 0.9, 0.6]} />
      <Eyes y={0.7} z={0.15} x={0.07} off={2} />
      <mesh position={[0, 0.65, 0.2]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <coneGeometry args={[0.04, 0.1, 8]} />
        <meshStandardMaterial color="#ff9f1c" roughness={0.4} />
      </mesh>
      <Arm p={[-0.26, 0.44, 0]} side={-1} c="#2b2d42" r={0.07} len={2} mode="flap" />
      <Arm p={[0.26, 0.44, 0]} side={1} c="#2b2d42" r={0.07} len={2} mode="flap" off={1} />
      <Ball p={[-0.1, 0.02, 0.12]} r={0.07} c="#ff9f1c" s={[1.3, 0.5, 1.5]} />
      <Ball p={[0.1, 0.02, 0.12]} r={0.07} c="#ff9f1c" s={[1.3, 0.5, 1.5]} />
    </Pet>
  )
}

// ---------- Rexy the dino: stomp, roar, tail-spin turn, double jump. Tap: BIG roar + stomp shake.
const dinoPose: PoseFn = (T, tp) => {
  const p: Pose = {}
  let a = sg(T, 12, 0, 3)
  if (a >= 0) {
    p.rz = Math.sin(a * Math.PI * 6) * 0.12
    p.y = Math.abs(Math.sin(a * Math.PI * 6)) * 0.05
  }
  a = sg(T, 12, 3, 4.5)
  if (a >= 0) {
    p.rx = -0.15 * bump(a)
    p.sy = 1 + 0.08 * bump(a)
  }
  a = sg(T, 12, 4.5, 7)
  if (a >= 0) p.ry = a * Math.PI * 2
  a = sg(T, 12, 7, 8.5)
  if (a >= 0) p.y = Math.abs(Math.sin(a * Math.PI * 2)) * 0.3
  if (tp < 1.6) {
    const k = tp / 1.6
    const s = 1 + 0.3 * bump(Math.min(k * 1.5, 1))
    p.sx = s
    p.sy = s
    p.sz = s
    p.rz = Math.sin(k * 60) * 0.08 * (1 - k)
  }
  return p
}

const DINO = { green: '#58d6a7', dark: '#3fbf93', belly: '#fff1c9', plate: '#ff9f6b' }

function Plate({ p, h, tilt = -0.6 }: { p: V3; h: number; tilt?: number }) {
  return (
    <mesh position={p} rotation={[tilt, 0, 0]} castShadow>
      <coneGeometry args={[h * 0.55, h, 5]} />
      <meshPhysicalMaterial color={DINO.plate} roughness={0.45} clearcoat={0.5} />
    </mesh>
  )
}

/** Big friendly head: snout, teeth, jaw that opens for a roar, blinking eyes, rosy cheeks, little crest. */
function DinoHead() {
  const party = useContext(PartyCtx)
  const head = useRef<Group>(null)
  const jaw = useRef<Group>(null)
  const tap = useContext(TapCtx)
  useFrame(({ clock }) => {
    if (!head.current || !jaw.current) return
    const t = clock.elapsedTime
    const a = sg(t, 12, 3, 4.5)
    const k = t - tap.current < 1.6 ? bump((t - tap.current) / 1.6) : a >= 0 ? bump(a) : 0
    const chew = sg(t, 12, 9, 11) >= 0 ? (Math.sin(t * 14) * 0.5 + 0.5) * 0.18 : 0
    head.current.rotation.x = -0.55 * k + Math.sin(t * 2) * 0.05
    head.current.rotation.z = Math.sin(t * 1.3) * 0.05 + (k > 0 ? Math.sin(t * 30) * 0.05 * k : 0)
    jaw.current.rotation.x = 0.85 * k + chew
  })
  const g = DINO.green
  return (
    <group ref={head} position={[0, 0.8, 0.12]}>
      <Ball p={[0, 0.02, 0]} r={0.27} c={g} s={[1.1, 0.95, 1.1]} />
      <Ball p={[0, -0.04, 0.26]} r={0.17} c={g} s={[1, 0.75, 1.25]} />
      <Ball glossy p={[-0.05, 0.0, 0.44]} r={0.018} c="#1f6f55" />
      <Ball glossy p={[0.05, 0.0, 0.44]} r={0.018} c="#1f6f55" />
      {[-0.075, -0.025, 0.025, 0.075].map((x) => (
        <mesh key={x} position={[x, -0.115, 0.33]} rotation={[Math.PI, 0, 0]}>
          <coneGeometry args={[0.014, 0.045, 6]} />
          <meshStandardMaterial color="#ffffff" roughness={0.3} />
        </mesh>
      ))}
      {/* lower jaw opens from the hinge */}
      <group ref={jaw} position={[0, -0.1, 0.12]}>
        <Ball p={[0, -0.03, 0.13]} r={0.12} c={DINO.dark} s={[1.05, 0.42, 1.35]} />
        <Ball p={[0, 0.0, 0.14]} r={0.085} c="#d8537c" s={[1, 0.3, 1.3]} />
        {[-0.05, 0.05].map((x) => (
          <mesh key={x} position={[x, 0.025, 0.27]}>
            <coneGeometry args={[0.012, 0.035, 6]} />
            <meshStandardMaterial color="#ffffff" roughness={0.3} />
          </mesh>
        ))}
      </group>
      <Eyes y={0.1} z={0.22} x={0.13} r={0.058} off={3} />
      <Ball p={[-0.13, 0.17, 0.2]} r={0.05} c={DINO.dark} s={[1.4, 0.55, 0.9]} />
      <Ball p={[0.13, 0.17, 0.2]} r={0.05} c={DINO.dark} s={[1.4, 0.55, 0.9]} />
      <Ball p={[-0.2, -0.04, 0.2]} r={0.045} c="#ffa6c0" s={[1.4, 0.8, 0.4]} />
      <Ball p={[0.2, -0.04, 0.2]} r={0.045} c="#ffa6c0" s={[1.4, 0.8, 0.4]} />
      <Plate p={[0, 0.3, 0.02]} h={0.14} tilt={-0.25} />
      <Plate p={[0, 0.27, -0.1]} h={0.12} tilt={-0.5} />
      {party && <PartyHat p={[0, 0.27, 0.1]} c={HAT_COLORS[3]} tilt={0.1} />}
    </group>
  )
}

/** Thick tapering tail made of linked segments that sway in a wave. */
function DinoTail() {
  const segs = useRef<(Group | null)[]>([])
  const tap = useContext(TapCtx)
  const R = [0.2, 0.16, 0.125, 0.09, 0.06]
  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    const fast = t - tap.current < 1.6 || sg(t, 12, 4.5, 7) >= 0
    segs.current.forEach((s, i) => {
      if (!s) return
      s.rotation.y = Math.sin(t * (fast ? 9 : 2.6) - i * 0.7) * (fast ? 0.35 : 0.22)
      s.rotation.x = 0.08 + Math.sin(t * 1.8 - i * 0.5) * 0.03
    })
  })
  const seg = (i: number): ReactNode => {
    if (i >= R.length) return null
    return (
      <group ref={(el) => { segs.current[i] = el }} position={[0, 0, i === 0 ? 0 : -R[i - 1] * 1.25]}>
        <Ball p={[0, 0, -R[i] * 0.9]} r={R[i]} c={i % 2 ? DINO.green : DINO.dark} s={[0.95, 0.9, 1.35]} />
        {i < 4 && <Plate p={[0, R[i] * 0.85, -R[i] * 0.9]} h={0.07 + R[i] * 0.3} tilt={-0.5} />}
        {seg(i + 1)}
      </group>
    )
  }
  return <group position={[0, 0.24, -0.26]}>{seg(0)}</group>
}

/** Chunky legs with three-toed feet that take little steps in place. */
function DinoLegs() {
  const feet = useRef<(Group | null)[]>([])
  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    feet.current.forEach((f, i) => {
      if (!f) return
      const s = Math.sin(t * 2.4 + i * Math.PI)
      f.position.y = Math.max(s, 0) * 0.035
      f.rotation.x = -Math.max(s, 0) * 0.25
    })
  })
  return (
    <>
      {[-1, 1].map((sx, i) => (
        <group key={sx} ref={(el) => { feet.current[i] = el }} position={[sx * 0.17, 0, 0]}>
          <Ball p={[0, 0.14, -0.02]} r={0.16} c={DINO.green} s={[0.85, 1.15, 1]} />
          <Ball p={[0, 0.04, 0.1]} r={0.1} c={DINO.dark} s={[1, 0.55, 1.6]} />
          {[-0.05, 0, 0.05].map((x) => (
            <Ball key={x} p={[x, 0.025, 0.26]} r={0.032} c={DINO.belly} s={[1, 0.8, 1.3]} />
          ))}
        </group>
      ))}
    </>
  )
}

function Dino() {
  const g = DINO.green
  return (
    <Pet position={[1.3, 0.07, 1.1]} pose={dinoPose} intro={2.1} name="Rexy" tagY={1.55} sound={petSfx.rexy} look={3}>
      <DinoLegs />
      <Ball p={[0, 0.34, -0.06]} r={0.3} c={g} s={[1.02, 1.1, 1.15]} />
      <Ball p={[0, 0.58, 0.04]} r={0.22} c={g} s={[1, 1.1, 1]} />
      <Ball p={[0, 0.36, 0.12]} r={0.25} c={DINO.belly} s={[0.85, 1.25, 0.6]} />
      {[0.5, 0.38, 0.26].map((y) => (
        <Ball key={y} p={[0, y, 0.255]} r={0.2} c="#ffe3a3" s={[0.8, 0.05, 0.25]} />
      ))}
      {[[-0.14, 0.52, -0.18], [0.12, 0.42, -0.24], [-0.1, 0.28, -0.3], [0.16, 0.6, -0.1]].map(([x, y, z], i) => (
        <Ball key={i} p={[x, y, z]} r={0.045} c={DINO.dark} s={[1, 1, 0.5]} />
      ))}
      <Plate p={[0, 0.9, -0.02]} h={0.13} tilt={-0.35} />
      <Plate p={[0, 0.76, -0.2]} h={0.16} tilt={-0.55} />
      <Plate p={[0, 0.58, -0.32]} h={0.17} tilt={-0.65} />
      <Plate p={[0, 0.4, -0.38]} h={0.14} tilt={-0.7} />
      <DinoHead />
      <DinoTail />
      <Arm p={[-0.24, 0.52, 0.2]} side={-1} c={g} r={0.045} len={1.2} />
      <Arm p={[0.24, 0.52, 0.2]} side={1} c={g} r={0.045} len={1.2} mode="wave" off={1.5} />
    </Pet>
  )
}

// ---------- Biscuit the cat: sleeps and breathes, stretches, lazily turns. Tap: startled arch-jump.
const catPose: PoseFn = (T, tp) => {
  const p: Pose = {}
  let a = sg(T, 14, 8, 11)
  if (a >= 0) {
    p.sx = 1 + bump(a) * 0.3
    p.sy = 1 - bump(a) * 0.12
  }
  a = sg(T, 14, 11, 14)
  if (a >= 0) p.ry = bump(a) * 0.5
  if (tp < 1.5) {
    const k = tp / 1.5
    const env = 1 - k
    p.y = Math.abs(Math.sin(k * Math.PI * 2)) * 0.35 * env
    p.sy = 1 + 0.4 * bump(Math.min(k * 2, 1)) * env
    p.sx = 1 - 0.2 * bump(Math.min(k * 2, 1)) * env
    p.rz = Math.sin(k * 50) * 0.1 * env
  }
  return p
}

function Cat() {
  const body = useRef<Group>(null)
  const bubbles = useRef<(Mesh | null)[]>([])
  const fur = '#f4b183'
  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    if (body.current) {
      body.current.scale.set(1, 1 + Math.sin(t * 1.6) * 0.045, 1 + Math.sin(t * 1.6) * 0.02)
    }
    bubbles.current.forEach((m, i) => {
      if (!m) return
      const p = (t * 0.2 + i / 3) % 1
      m.position.set(0.1 + p * 0.25 + Math.sin(p * 8) * 0.04, 0.75 + p * 0.8, 0.4)
      m.scale.setScalar(0.05 + p * 0.15)
      ;(m.material as { opacity: number }).opacity = 0.7 * (1 - p)
    })
  })
  return (
    <Pet position={[2.55, 0.07, 1.0]} pose={catPose} intro={2.4} name="Biscuit" tagY={0.8} sound={petSfx.biscuit} hat={[0, 0.41, 0.36]} look={4}>
      <group ref={body}>
        <Ball p={[0, 0.2, 0]} r={0.32} c={fur} s={[1.3, 0.75, 1]} />
        <Ball p={[0, 0.22, 0.38]} r={0.19} c={fur} />
        <Ball p={[-0.11, 0.42, 0.38]} r={0.06} c={fur} s={[0.8, 1.2, 0.5]} />
        <Ball p={[0.11, 0.42, 0.38]} r={0.06} c={fur} s={[0.8, 1.2, 0.5]} />
        <Ball p={[0, 0.2, 0.55]} r={0.1} c="#fff1e6" s={[1.2, 0.8, 0.8]} />
        <Ball glossy p={[0, 0.24, 0.62]} r={0.025} c="#ff7aa2" />
        <Ball glossy p={[-0.075, 0.28, 0.54]} r={0.035} c="#22223b" s={[1.4, 0.25, 0.5]} />
        <Ball glossy p={[0.075, 0.28, 0.54]} r={0.035} c="#22223b" s={[1.4, 0.25, 0.5]} />
        <mesh position={[0.05, 0.12, -0.05]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <torusGeometry args={[0.36, 0.07, 10, 24, Math.PI * 1.2]} />
          <meshPhysicalMaterial color={fur} roughness={0.85} sheen={1} sheenColor="#ffffff" />
        </mesh>
      </group>
      {[0, 1, 2].map((i) => (
        <mesh key={i} ref={(el) => { bubbles.current[i] = el }}>
          <sphereGeometry args={[1, 16, 16]} />
          <meshBasicMaterial color="#cfe8ff" transparent opacity={0.6} />
        </mesh>
      ))}
    </Pet>
  )
}

// ---------- Bao the panda: munches bamboo, kung-fu moves, spin kick, polite bow, a big sneeze, waves. Tap: "Hi-yah!" flying jump.
const baoPose: PoseFn = (T, tp) => {
  const p: Pose = {}
  let a = sg(T, 14, 0, 3.5) // munch
  if (a >= 0) {
    p.rx = 0.12 + Math.sin(a * Math.PI * 12) * 0.05
    p.y = Math.abs(Math.sin(a * Math.PI * 12)) * 0.015
  }
  a = sg(T, 14, 3.5, 6.5) // kung-fu stance, turning side to side
  if (a >= 0) {
    p.sy = 0.92
    p.sx = 1.05
    p.rx = 0.1
    p.rz = Math.sin(a * Math.PI * 8) * 0.06
    p.ry = Math.sin(a * Math.PI * 4) * 0.4
  }
  a = sg(T, 14, 6.5, 8.5) // spin kick
  if (a >= 0) {
    p.ry = a * Math.PI * 4
    p.y = bump(a) * 0.32
    p.rz = bump(a) * 0.22
  }
  a = sg(T, 14, 8.5, 10) // polite bow
  if (a >= 0) p.rx = bump(a) * 0.55
  a = sg(T, 14, 10, 11.5) // ahh... ahh... ACHOO!
  if (a >= 0) {
    if (a < 0.7) {
      p.rx = -0.3 * (a / 0.7)
      p.sy = 1 + (a / 0.7) * 0.05
    } else {
      const k = (a - 0.7) / 0.3
      p.rx = -0.3 * (1 - k) + 0.4 * bump(k)
      p.sy = 1.05 - 0.12 * bump(k)
      p.y = bump(k) * 0.08
    }
  }
  a = sg(T, 14, 12, 14) // happy sway
  if (a >= 0) p.rz = Math.sin(a * Math.PI * 4) * 0.12
  if (tp < 1.3) {
    const k = tp / 1.3
    p.ry = k * Math.PI * 4
    p.y = (p.y ?? 0) + bump(k) * 0.6
    p.rx = -0.25 * bump(k)
    p.sy = 1 + Math.sin(k * Math.PI * 8) * 0.06 * (1 - k)
  }
  return p
}

/** Panda arm that can throw kung-fu punches, wave hello, and thrust out on a tap. */
function PandaArm({ p, side, c, off = 0 }: { p: V3; side: 1 | -1; c: string; off?: number }) {
  const g = useRef<Group>(null)
  const tap = useContext(TapCtx)
  useFrame(({ clock }) => {
    if (!g.current) return
    const t = clock.elapsedTime
    let x = 0
    let z = 0.28 + Math.sin(t * 2 + off) * 0.05
    const k = sg(t, 14, 3.5, 6.5)
    if (k >= 0) {
      x = -Math.max(Math.sin(k * Math.PI * 8 + (side > 0 ? 0 : Math.PI)), 0) * 1.6
      z = 0.5
    }
    const w = sg(t, 14, 12, 14)
    if (w >= 0 && side > 0) z = 2.3 + Math.sin(t * 9) * 0.35
    if (t - tap.current < 1.3) {
      x = -1.4
      z = 0.45
    }
    g.current.rotation.set(x, 0, side * z)
  })
  return (
    <group ref={g} position={p}>
      <Ball p={[0, -0.075 * 1.7 * 0.9, 0]} r={0.075} c={c} s={[0.7, 1.7, 0.7]} />
    </group>
  )
}

function Panda() {
  const black = '#2b2d42'
  return (
    <Pet position={[3.5, 0.07, 0.45]} pose={baoPose} intro={2.7} name="Bao" tagY={1.25} sound={petSfx.bao} hat={[0, 0.97, 0.03]} look={5}>
      <Ball p={[-0.15, 0.08, 0.12]} r={0.1} c={black} s={[1, 0.8, 1.3]} />
      <Ball p={[0.15, 0.08, 0.12]} r={0.1} c={black} s={[1, 0.8, 1.3]} />
      <Ball p={[0, 0.27, 0]} r={0.29} c="#ffffff" s={[1, 1, 0.92]} />
      <Ball p={[0, 0.25, 0.2]} r={0.2} c="#f7f7fb" s={[1.2, 1, 0.5]} />
      <Ball p={[0, 0.74, 0]} r={0.26} c="#ffffff" s={[1.12, 0.95, 1]} />
      <Ball p={[-0.22, 0.97, 0]} r={0.1} c={black} />
      <Ball p={[0.22, 0.97, 0]} r={0.1} c={black} />
      <Ball p={[-0.11, 0.76, 0.2]} r={0.075} c={black} s={[0.9, 1.3, 0.5]} />
      <Ball p={[0.11, 0.76, 0.2]} r={0.075} c={black} s={[0.9, 1.3, 0.5]} />
      <Eyes y={0.77} z={0.235} x={0.11} r={0.03} off={0.7} />
      <Ball p={[0, 0.68, 0.23]} r={0.1} c="#ffffff" s={[1.1, 0.8, 0.7]} />
      <Ball glossy p={[0, 0.7, 0.3]} r={0.035} c={black} s={[1.3, 0.8, 0.8]} />
      <Ball p={[-0.17, 0.66, 0.2]} r={0.045} c="#ffb3c6" s={[1.4, 0.8, 0.4]} />
      <Ball p={[0.17, 0.66, 0.2]} r={0.045} c="#ffb3c6" s={[1.4, 0.8, 0.4]} />
      <PandaArm p={[-0.29, 0.42, 0.06]} side={-1} c={black} />
      <PandaArm p={[0.29, 0.42, 0.06]} side={1} c={black} off={1} />
      {/* bamboo snack */}
      <mesh position={[0.34, 0.2, 0.28]} rotation={[0, 0, 0.12]} castShadow>
        <cylinderGeometry args={[0.025, 0.025, 0.55, 8]} />
        <meshStandardMaterial color="#7bc96f" roughness={0.5} />
      </mesh>
      <Ball p={[0.37, 0.5, 0.28]} r={0.05} c="#5fb35a" s={[1.8, 0.4, 0.9]} />
    </Pet>
  )
}

// ---------- Butterflies: each flies its own loop. Tap: loop-the-loop with a spin.
function Butterfly({ color, radius, speed, offset, y, name }: { color: string; radius: number; speed: number; offset: number; y: number; name: string }) {
  const g = useRef<Group>(null)
  const l = useRef<Group>(null)
  const r = useRef<Group>(null)
  const tapAt = useRef(-99)
  const clock = useThree((s) => s.clock)
  const [line, say] = useTalk(name)
  useFrame(({ clock: c }) => {
    const T = c.elapsedTime
    const t = T * speed + offset
    const tp = T - tapAt.current
    if (g.current) {
      let yy = y + Math.sin(t * 2) * 0.3
      let rad = radius
      let spin = 0
      if (tp < 1.4) {
        const k = tp / 1.4
        yy += Math.sin(k * Math.PI * 2) * 0.55
        rad += Math.sin(k * Math.PI) * 0.5
        spin = k * Math.PI * 4
      }
      g.current.position.set(Math.cos(t) * rad, yy, Math.sin(t) * rad * 0.6 + 0.3)
      g.current.rotation.set(0, -t + Math.PI, spin)
      g.current.scale.setScalar(Math.max(popCurve(T, 2.6 + offset * 0.1), 0.0001))
    }
    const flap = Math.sin(T * (tp < 1.4 ? 24 : 14) + offset) * 0.9
    if (l.current) l.current.rotation.z = flap
    if (r.current) r.current.rotation.z = -flap
  })
  return (
    <group
      ref={g}
      onClick={(e) => {
        e.stopPropagation()
        tapAt.current = clock.elapsedTime
        sfx[name.toLowerCase() as 'petal' | 'misty' | 'sunny']()
        say()
        if (g.current) burst([g.current.position.x, g.current.position.y, g.current.position.z])
      }}
      onPointerOver={() => { document.body.style.cursor = 'pointer' }}
      onPointerOut={() => { document.body.style.cursor = '' }}
    >
      <mesh>
        <sphereGeometry args={[0.28, 8, 8]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>
      <group ref={l}>
        <Ball glossy p={[-0.1, 0.02, 0]} r={0.1} c={color} s={[1, 0.15, 1.1]} />
        <Ball glossy p={[-0.08, 0.02, 0.09]} r={0.06} c="#ffffff" s={[1, 0.15, 1]} />
      </group>
      <group ref={r}>
        <Ball glossy p={[0.1, 0.02, 0]} r={0.1} c={color} s={[1, 0.15, 1.1]} />
        <Ball glossy p={[0.08, 0.02, 0.09]} r={0.06} c="#ffffff" s={[1, 0.15, 1]} />
      </group>
      <Ball glossy p={[0, 0, 0]} r={0.035} c="#22223b" s={[1, 1, 2.5]} />
      <NameTag name={name} y={0.32} delay={3.4 + offset * 0.1} />
      <Bubble text={line} y={0.9} />
    </group>
  )
}

export default function Critters({ party = false }: { party?: boolean }) {
  useEffect(() => {
    const t = window.setTimeout(preloadPetSounds, 1500)
    return () => window.clearTimeout(t)
  }, [])
  return (
    <PartyCtx.Provider value={party}>
    <group>
      <Bunny />
      <Teddy />
      <Penguin />
      <Dino />
      <Cat />
      <Panda />
      <Butterfly color="#ff7aa2" radius={2.6} speed={0.7} offset={0} y={1.6} name="Petal" />
      <Butterfly color="#7aa2ff" radius={2.2} speed={0.9} offset={2} y={1.9} name="Misty" />
      <Butterfly color="#ffd166" radius={3} speed={0.6} offset={4} y={1.3} name="Sunny" />
    </group>
    </PartyCtx.Provider>
  )
}
