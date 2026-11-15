import { Sparkles } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { dawn, worlds, type Vec3 } from '../config/scene'
import { Drape, Fireworks, GlowFigure, Mandap, Palace } from '../components/Architecture'
import { DiyaField, row } from '../components/Diya'
import { Garland } from '../components/Garland'
import { canopyGeometry, GREENS, Instanced, ridgeGeometry, trunkGeometry, type Spot } from '../components/Landscape'
import { leafGeometry, marigoldGeometry } from '../lib/geometry'
import { FlowerBed } from './Verandah'
import { GlowPath, LightBeam, Orb, SoulTrail } from './StoryLights'
import { grass, stoneTextures } from '../lib/textures'
import { anim } from '../state/anim'

/* ──────────────────────────────────────────────────────────────────────────
 * The 3D worlds behind the page's chapter sections: Our Story, Haldi, Mehendi
 * and the Wedding. Each sits far from the others (see `worlds` in scene.ts) and
 * is only visible while its chapter is on screen.
 * ────────────────────────────────────────────────────────────────────────── */

const smooth = THREE.MathUtils.smoothstep
const lerp = THREE.MathUtils.lerp

/** Shared ground for a chapter world: a lawn, a ring of hills and trees around the edges. */
function WorldBase({ centre, seed = 1, trees = 70 }: { centre: Vec3; seed?: number; trees?: number }) {
  const [cx, , cz] = centre
  const lawn = useMemo(() => {
    const t = grass().clone()
    t.repeat.set(90, 90)
    t.needsUpdate = true
    return new THREE.MeshStandardMaterial({ map: t, roughness: 0.95 })
  }, [])
  const M = dawn.day.mountains
  const ridges = useMemo(
    () => [
      ridgeGeometry({ radius: 260, from: 0, to: 360, peak: 70, seed: seed * 7, low: M.far[0], high: M.far[1], centre }),
      ridgeGeometry({ radius: 170, from: 200, to: 340, peak: 34, seed: seed * 11, low: M.mid[0], high: M.mid[1], centre }),
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  )
  const ridgeMat = useMemo(() => new THREE.MeshLambertMaterial({ vertexColors: true, fog: false, side: THREE.DoubleSide }), [])
  const spots = useMemo(() => {
    let s = seed * 97
    const r = () => ((s = (s * 16807) % 2147483647) / 2147483647)
    const out: Spot[] = []
    while (out.length < trees) {
      const a = r() * Math.PI * 2
      const d = 30 + r() * 90
      const x = Math.cos(a) * d
      const z = Math.sin(a) * d
      if (z > 0 && Math.abs(x) < 30) continue // keep the camera's view in clear
      out.push({ x: cx + x, z: cz + z, s: 1.6 + r() * 1.8, rot: r() * 6.28 })
    }
    return out
  }, [cx, cz, seed, trees])
  const geo = useMemo(() => ({ canopy: canopyGeometry(), trunk: trunkGeometry() }), [])
  const mats = useMemo(
    () => ({ canopy: new THREE.MeshStandardMaterial({ roughness: 0.9 }), bark: new THREE.MeshStandardMaterial({ color: '#4a3424', roughness: 1 }) }),
    [],
  )
  return (
    <group>
      <mesh material={lawn} rotation-x={-Math.PI / 2} position={[cx, 0, cz]}>
        <circleGeometry args={[420, 48]} />
      </mesh>
      {ridges.map((g, i) => (
        <mesh key={i} geometry={g} material={ridgeMat} />
      ))}
      <Instanced geometry={geo.trunk} material={mats.bark} spots={spots} />
      <Instanced geometry={geo.canopy} material={mats.canopy} spots={spots} colors={GREENS} />
    </group>
  )
}

function Paving({ centre, size, tint }: { centre: Vec3; size: [number, number]; tint: string }) {
  const m = useMemo(() => {
    const t = stoneTextures('sand')
    const map = t.map.clone()
    map.repeat.set(size[0] / 4, size[1] / 4)
    map.needsUpdate = true
    return new THREE.MeshStandardMaterial({ map, color: tint, roughness: 0.8 })
  }, [size, tint])
  return (
    <mesh material={m} rotation-x={-Math.PI / 2} position={[centre[0], 0.02, centre[2]]}>
      <planeGeometry args={size} />
    </mesh>
  )
}

/* ── Our Story ───────────────────────────────────────────────────────────── */

const at = (c: Vec3, x: number, y: number, z: number): Vec3 => [c[0] + x, c[1] + y, c[2] + z]

export function StoryWorld() {
  const C = worlds.story
  const groom = useRef<THREE.Group>(null)
  const bride = useRef<THREE.Group>(null)
  const live = useRef({ p: 0, lights: 0, fire: 0, beam: 0, orb: 0, lift: 0, trail: 0, walk: 0, into: 0, reveal: 0 })

  // path points: from each palace door to the meeting place, then into the mandap
  const doors = { groom: new THREE.Vector3(...at(C, -9.6, 0, -4.4)), bride: new THREE.Vector3(...at(C, 9.6, 0, -4.4)) }
  const meet = { groom: new THREE.Vector3(...at(C, -0.9, 0, 6.2)), bride: new THREE.Vector3(...at(C, 0.9, 0, 6.2)) }
  const seat = { groom: new THREE.Vector3(...at(C, -1.1, 0.42, 1.25)), bride: new THREE.Vector3(...at(C, 1.1, 0.42, 1.25)) }
  const fire = new THREE.Vector3(...at(C, 0, 0.42, 0))
  const L1 = doors.groom.distanceTo(meet.groom)
  const L2 = meet.groom.distanceTo(seat.groom)

  const lanterns = useMemo(
    () => [
      ...row(at(C, -9, 0.05, -2.6), at(C, -1.8, 0.05, 5.2), 9),
      ...row(at(C, 9, 0.05, -2.6), at(C, 1.8, 0.05, 5.2), 9),
      ...row(at(C, -2.2, 0.05, 8.5), at(C, 2.2, 0.05, 8.5), 5),
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  )
  /** each path lamp catches fire as a soul walks past it; the front row lights from the centre out once they meet */
  const lanternLit = (i: number) => {
    const { walk, p } = live.current
    if (i < 18) {
      const k = (i % 9) / 9
      return smooth(walk, k, k + 0.07)
    }
    const j = Math.abs(i - 20)
    return smooth(p, 0.47 + j * 0.02, 0.5 + j * 0.02)
  }

  const place = (g: THREE.Group | null, who: 'groom' | 'bride', p: number, t: number) => {
    if (!g) return
    const side = who === 'groom' ? -1 : 1
    const { walk, into } = live.current
    const v = new THREE.Vector3().lerpVectors(doors[who], meet[who], walk)
    v.lerp(seat[who], into)
    let facing = Math.atan2(meet[who].x - doors[who].x, meet[who].z - doors[who].z)
    if (walk >= 1 && into <= 0) facing = side < 0 ? Math.PI / 2 : -Math.PI / 2 // face each other
    if (into > 0) facing = Math.PI * 0 + (side < 0 ? 0.4 : -0.4) + Math.PI // turn toward the fire
    // saat phere: circle the fire together at the end
    const pheras = smooth(p, 0.86, 1)
    if (pheras > 0) {
      const a = pheras * Math.PI * 2 + (side < 0 ? Math.PI : 0) + Math.PI / 2
      const ring = new THREE.Vector3(fire.x + Math.cos(a) * 1.6, seat[who].y, fire.z + Math.sin(a) * 1.6)
      v.lerp(ring, Math.min(1, pheras * 6))
      facing = -a
    }
    const moving = (walk > 0 && walk < 1) || (into > 0 && into < 1) || (pheras > 0 && pheras < 1)
    g.position.copy(v)
    g.position.y += moving ? Math.abs(Math.sin(t * 6 + side)) * 0.04 : 0
    g.rotation.y = facing
    // the soul takes form inside its orb of light
    const form = smooth(p, 0.06, 0.12)
    g.scale.setScalar(Math.max(0.001, form))
    g.visible = form > 0.002
  }

  useFrame(({ clock }) => {
    if (anim.chapter !== 'story') return
    const p = anim.chapterP
    const L = live.current
    L.p = p
    // 0 → 0.12: columns of light at the palace doors; an orb rises in each and becomes a figure
    L.beam = smooth(p, 0.0, 0.05) * (1 - smooth(p, 0.12, 0.22))
    L.orb = smooth(p, 0.01, 0.06) * (1 - smooth(p, 0.09, 0.14)) + 0.0
    L.lift = smooth(p, 0.015, 0.075)
    L.trail = smooth(p, 0.06, 0.11)
    // 0.11 → 0.48: walk toward each other, lighting the path and the lamps
    L.walk = smooth(p, 0.11, 0.48)
    L.into = smooth(p, 0.64, 0.8)
    L.reveal = (L.walk * L1 + L.into * L2) / (L1 + L2)
    L.lights = smooth(p, 0.55, 0.68)
    L.fire = smooth(p, 0.7, 0.8)
    const t = clock.elapsedTime
    place(groom.current, 'groom', p, t)
    place(bride.current, 'bride', p, t)
  })

  const paths = useMemo(
    () => ({
      groom: [doors.groom, meet.groom, seat.groom].map((v) => v.toArray() as Vec3),
      bride: [doors.bride, meet.bride, seat.bride].map((v) => v.toArray() as Vec3),
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  )
  const GOLD = '#ffc76b'
  const ROSE = '#ff8fa8'

  return (
    <group>
      <WorldBase centre={C} seed={2} />
      <Paving centre={at(C, 0, 0, 1)} size={[34, 26]} tint="#e9d2a8" />
      <Palace position={at(C, -13, 0, -9)} rotationY={0.62} tint="#c98f62" scale={0.9} />
      <Palace position={at(C, 13, 0, -9)} rotationY={-0.62} tint="#b5674e" scale={0.9} />
      <Mandap position={C} lights={() => live.current.lights} fire={() => live.current.fire} />
      <GlowFigure kind="groom" groupRef={groom} />
      <GlowFigure kind="bride" groupRef={bride} />

      {/* the lights of the two souls */}
      <LightBeam chapter="story" position={doors.groom.toArray() as Vec3} color={GOLD} level={() => live.current.beam} />
      <LightBeam chapter="story" position={doors.bride.toArray() as Vec3} color={ROSE} level={() => live.current.beam} />
      <Orb chapter="story" target={groom} color={GOLD} level={() => live.current.orb} lift={() => live.current.lift} />
      <Orb chapter="story" target={bride} color={ROSE} level={() => live.current.orb} lift={() => live.current.lift} />
      <SoulTrail chapter="story" target={groom} color={GOLD} strength={() => live.current.trail} />
      <SoulTrail chapter="story" target={bride} color={ROSE} strength={() => live.current.trail} />
      <GlowPath chapter="story" width={1.2} points={paths.groom} color={GOLD} reveal={() => live.current.reveal} />
      <GlowPath chapter="story" width={1.2} points={paths.bride} color={ROSE} reveal={() => live.current.reveal} />
      <DiyaField positions={lanterns} scale={2.2} lit={lanternLit} />

      <StoryFlowers centre={C} doors={doors} meet={meet} />
      <Sparkles count={60} scale={[30, 10, 30]} position={at(C, 0, 5, 0)} size={3} speed={0.3} color="#ffe2a8" />
    </group>
  )
}

const PINKS = ['#ff5fa2', '#ff86bd', '#f9a8d4', '#ec4899', '#ffc2dc']
const REDS = ['#d7142b', '#e11d48', '#b0102a', '#f43f5e']
const YELLOWS_F = ['#ffd000', '#ffb000', '#ff9500', '#ffe14d']
const MIXED = [...PINKS, ...REDS, ...YELLOWS_F]
const BLOSSOM = ['#f9a8d4', '#f472b6', '#fbcfe8', '#fda4af', '#ffd1e3', '#fb7185']

/**
 * Flowers all over the story world: beds lining both paths, a flower arch where the two
 * meet, a ring of flowers round the mandap, flowering trees behind it, and clumps on the lawn.
 */
function StoryFlowers({ centre: C, doors, meet }: { centre: Vec3; doors: Record<'groom' | 'bride', THREE.Vector3>; meet: Record<'groom' | 'bride', THREE.Vector3> }) {
  const beds = useMemo(() => {
    const out: { from: Vec3; to: Vec3; palette: string[]; seed: number }[] = []
    let seed = 11
    for (const who of ['groom', 'bride'] as const) {
      const a = doors[who]
      const b = meet[who]
      const d = b.clone().sub(a).normalize()
      const perp = new THREE.Vector3(-d.z, 0, d.x) // points away from the centre on one side, toward it on the other
      const outward = who === 'groom' ? -1 : 1
      const along = (t: number, off: number) => a.clone().lerp(b, t).addScaledVector(perp, off * outward).toArray() as Vec3
      // a border on the far side of the path only, so the glowing path stays in view from the camera
      out.push({ from: along(0.12, -1.3), to: along(0.62, -1.3), palette: who === 'groom' ? [...YELLOWS_F, ...REDS] : [...PINKS, ...REDS], seed: seed++ })
    }
    // round the mandap platform (sides and back, the front stays open)
    const R = 4.3
    out.push({ from: at(C, -R, 0, -R), to: at(C, R, 0, -R), palette: MIXED, seed: seed++ })
    out.push({ from: at(C, -R, 0, -R + 0.9), to: at(C, -R, 0, 2.2), palette: PINKS, seed: seed++ })
    out.push({ from: at(C, R, 0, -R + 0.9), to: at(C, R, 0, 2.2), palette: PINKS, seed: seed++ })
    // foreground clumps on the lawn, toward the camera
    const clumps: [number, number, number, number][] = [
      [-6.5, 10.5, -3.8, 12.5], [3.8, 12.5, 6.5, 10.5], [-11, 8, -8.5, 10.5], [8.5, 10.5, 11, 8],
      [-14.5, 3, -13, 6.5], [13, 6.5, 14.5, 3], [-4.5, 15.5, -1.8, 16.5], [1.8, 16.5, 4.5, 15.5],
    ]
    clumps.forEach(([x0, z0, x1, z1], i) => out.push({ from: at(C, x0, 0, z0), to: at(C, x1, 0, z1), palette: [PINKS, REDS, YELLOWS_F, MIXED][i % 4], seed: seed++ }))
    return out
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // flower arch framing the meeting place
  const arch = useMemo(() => {
    const X = 2.4
    const Z = 7.3
    const strands: { top: Vec3; length: number }[] = []
    for (const sx of [-X, X])
      for (let k = 0; k < 8; k++) {
        const a = (k / 8) * Math.PI * 2
        strands.push({ top: at(C, sx + Math.cos(a) * 0.16, 3.5, Z + Math.sin(a) * 0.16), length: 3.45 })
      }
    const swags: { from: Vec3; to: Vec3; sag: number }[] = []
    for (let r = 0; r < 4; r++) {
      const dz = (r - 1.5) * 0.09
      swags.push({ from: at(C, -X, 3.45 + (r % 2) * 0.08, Z + dz), to: at(C, X, 3.45 + (r % 2) * 0.08, Z + dz), sag: -0.75 })
    }
    // hanging tassels under the arch
    const hang: { top: Vec3; length: number }[] = []
    for (let i = 1; i < 10; i++) {
      const t = i / 10
      const x = -X + 2 * X * t
      const y = 3.45 + 0.75 * 4 * t * (1 - t)
      hang.push({ top: at(C, x, y - 0.05, Z), length: 0.35 + 0.25 * Math.sin(t * Math.PI) })
    }
    return { strands, swags, hang }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const trees = useMemo(() => {
    const spots: Spot[] = []
    const pts: [number, number, number][] = [
      [-7, -8, 1.25], [-3.5, -10.5, 1.4], [0, -9, 1.5], [3.5, -10.5, 1.4], [7, -8, 1.25],
      [-19, -3, 1.4], [-21, 3, 1.3], [-18.5, 9, 1.2], [19, -3, 1.4], [21, 3, 1.3], [18.5, 9, 1.2],
      [-16, -14, 1.5], [16, -14, 1.5], [-9, -15, 1.3], [9, -15, 1.3],
    ]
    pts.forEach(([x, z, s], i) => spots.push({ x: C[0] + x, z: C[2] + z, s, rot: i * 1.3 }))
    return spots
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  const geo = useMemo(() => ({ canopy: canopyGeometry(), trunk: trunkGeometry() }), [])
  const mats = useMemo(
    () => ({ canopy: new THREE.MeshStandardMaterial({ roughness: 0.85 }), bark: new THREE.MeshStandardMaterial({ color: '#5a3b2a', roughness: 1 }) }),
    [],
  )

  return (
    <group>
      {beds.map((b, i) => (
        <FlowerBed key={i} {...b} blooms={26} bloomSize={0.085} gap={0.6} />
      ))}
      <Garland swags={arch.swags} strands={[...arch.strands, ...arch.hang]} palette={MIXED} spacing={0.07} lite size={1.3} />
      <Instanced geometry={geo.trunk} material={mats.bark} spots={trees} />
      <Instanced geometry={geo.canopy} material={mats.canopy} spots={trees} colors={BLOSSOM} />
    </group>
  )
}

/* ── Haldi ───────────────────────────────────────────────────────────────── */

const YELLOWS = ['#ffd000', '#ffb000', '#ff9500', '#ffe14d', '#f7c600']

function BananaPlant({ position, scale = 1 }: { position: Vec3; scale?: number }) {
  const leaf = useMemo(() => {
    const g = leafGeometry(1.8, 0.45)
    return g
  }, [])
  return (
    <group position={position} scale={scale}>
      <mesh position={[0, 0.9, 0]}>
        <cylinderGeometry args={[0.12, 0.18, 1.8, 10]} />
        <meshStandardMaterial color="#7c8f3a" roughness={0.8} />
      </mesh>
      {Array.from({ length: 7 }, (_, i) => (
        <mesh key={i} geometry={leaf} position={[0, 1.8, 0]} rotation={[-0.6 - (i % 2) * 0.3, (i / 7) * Math.PI * 2, 0]}>
          <meshStandardMaterial color={i % 2 ? '#4f8f2a' : '#5fa232'} roughness={0.6} side={THREE.DoubleSide} />
        </mesh>
      ))}
    </group>
  )
}

function Urli({ position, fill = '#f2b705' }: { position: Vec3; fill?: string }) {
  const bowl = useMemo(() => {
    const p: [number, number][] = [[0, 0], [0.25, 0], [0.42, 0.08], [0.5, 0.2], [0.52, 0.24], [0.48, 0.24], [0.4, 0.14], [0, 0.12]]
    return new THREE.LatheGeometry(p.map(([r, y]) => new THREE.Vector2(r, y)), 32)
  }, [])
  return (
    <group position={position}>
      <mesh geometry={bowl}>
        <meshStandardMaterial color="#c99a3a" metalness={0.85} roughness={0.3} />
      </mesh>
      <mesh position={[0, 0.2, 0]} rotation-x={-Math.PI / 2}>
        <circleGeometry args={[0.44, 32]} />
        <meshStandardMaterial color={fill} roughness={0.7} />
      </mesh>
    </group>
  )
}

function MarigoldPile({ position, radius = 0.5, palette = YELLOWS }: { position: Vec3; radius?: number; palette?: string[] }) {
  const geo = useMemo(() => marigoldGeometry(0.05), [])
  const N = 90
  return (
    <instancedMesh
      ref={(m) => {
        if (!m || m.userData.done) return
        const mm = new THREE.Matrix4()
        const c = new THREE.Color()
        for (let i = 0; i < N; i++) {
          const a = i * 2.399
          const d = Math.sqrt(i / N) * radius
          const h = (1 - d / radius) * radius * 0.6
          mm.makeTranslation(Math.cos(a) * d, 0.05 + h, Math.sin(a) * d)
          m.setMatrixAt(i, mm)
          m.setColorAt(i, c.set(palette[i % palette.length]))
        }
        m.instanceMatrix.needsUpdate = true
        if (m.instanceColor) m.instanceColor.needsUpdate = true
        m.userData.done = true
      }}
      args={[geo, undefined, N]}
      position={position}
    >
      <meshStandardMaterial roughness={0.85} />
    </instancedMesh>
  )
}

function Canopy({ centre, palette, poleColor }: { centre: Vec3; palette: string[]; poleColor: string }) {
  const S = 4
  const H = 4.4
  const corners: Vec3[] = [at(centre, -S, 0, -S), at(centre, S, 0, -S), at(centre, S, 0, S), at(centre, -S, 0, S)]
  const garland = useMemo(() => {
    const top = corners.map((c) => [c[0], H, c[2]] as Vec3)
    const mid = at(centre, 0, H + 0.6, 0)
    return {
      swags: [
        ...top.map((c, i) => ({ from: c, to: top[(i + 1) % 4], sag: 0.6 })),
        ...top.map((c) => ({ from: c, to: mid, sag: 0.25 })),
      ],
      strands: Array.from({ length: 16 }, (_, i) => {
        const side = Math.floor(i / 4)
        const t = ((i % 4) + 0.5) / 4
        const a = top[side]
        const b = top[(side + 1) % 4]
        return { top: [lerp(a[0], b[0], t), H - 0.5, lerp(a[2], b[2], t)] as Vec3, length: 1.4 }
      }),
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  return (
    <group>
      {corners.map((c, i) => (
        <mesh key={i} position={[c[0], H / 2, c[2]]}>
          <cylinderGeometry args={[0.09, 0.11, H, 10]} />
          <meshStandardMaterial color={poleColor} roughness={0.7} />
        </mesh>
      ))}
      <Garland {...garland} palette={palette} size={1.2} />
    </group>
  )
}

export function HaldiWorld() {
  const C = worlds.haldi
  return (
    <group>
      <WorldBase centre={C} seed={3} />
      <Paving centre={C} size={[16, 16]} tint="#f5dfaa" />
      <Canopy centre={C} palette={YELLOWS} poleColor="#f2c230" />
      {/* backdrop of yellow and marigold drapes */}
      {[-3, -1.5, 0, 1.5, 3].map((x, i) => (
        <Drape key={x} position={at(C, x, 4.2, -4.2)} size={[1.6, 4.2]} color={i % 2 ? '#ffb000' : '#ffd84a'} />
      ))}
      {/* the chowki where haldi is applied */}
      <mesh position={at(C, 0, 0.25, -1)}>
        <boxGeometry args={[1.8, 0.5, 1.1]} />
        <meshStandardMaterial color="#8a5a2b" roughness={0.7} />
      </mesh>
      <mesh position={at(C, 0, 0.52, -1)}>
        <boxGeometry args={[1.7, 0.06, 1.0]} />
        <meshStandardMaterial color="#ffcf2e" roughness={0.8} />
      </mesh>
      <Urli position={at(C, -1.6, 0.02, 0.6)} />
      <Urli position={at(C, 1.6, 0.02, 0.6)} fill="#ffd84a" />
      <Urli position={at(C, 0, 0.02, 1.4)} fill="#ff9500" />
      <MarigoldPile position={at(C, -2.6, 0, -0.4)} />
      <MarigoldPile position={at(C, 2.6, 0, -0.4)} />
      <BananaPlant position={at(C, -4.6, 0, -3.6)} scale={1.4} />
      <BananaPlant position={at(C, 4.6, 0, -3.6)} scale={1.4} />
      <BananaPlant position={at(C, -5.2, 0, 2)} />
      <BananaPlant position={at(C, 5.2, 0, 2)} />
      <DiyaField positions={row(at(C, -2.4, 0.05, 2.6), at(C, 2.4, 0.05, 2.6), 7)} scale={1.4} />
      <Sparkles count={80} scale={[10, 5, 10]} position={at(C, 0, 2.5, 0)} size={4} speed={0.3} color="#ffd34d" />
    </group>
  )
}

/* ── Mehendi ─────────────────────────────────────────────────────────────── */

const MEHENDI = ['#2f8f3a', '#ff5fa2', '#ffffff', '#ff8fc0', '#5fbf4a']

function Jhoola({ position }: { position: Vec3 }) {
  const seat = useRef<THREE.Group>(null)
  useFrame(({ clock }) => {
    if (seat.current) seat.current.rotation.x = Math.sin(clock.elapsedTime * 1.2) * 0.12
  })
  const ropeGarlands = useMemo(
    () => ({
      swags: [-0.75, 0.75].flatMap((x) => [
        { from: [x, 2.9, -0.25] as Vec3, to: [x, 0.65, -0.25] as Vec3, sag: 0.02 },
        { from: [x, 2.9, 0.25] as Vec3, to: [x, 0.65, 0.25] as Vec3, sag: 0.02 },
      ]),
    }),
    [],
  )
  return (
    <group position={position}>
      {[-1.3, 1.3].map((x) => (
        <mesh key={x} position={[x, 1.6, 0]}>
          <cylinderGeometry args={[0.08, 0.1, 3.2, 10]} />
          <meshStandardMaterial color="#6b3f1f" roughness={0.7} />
        </mesh>
      ))}
      <mesh position={[0, 3.15, 0]} rotation-z={Math.PI / 2}>
        <cylinderGeometry args={[0.09, 0.09, 2.9, 10]} />
        <meshStandardMaterial color="#6b3f1f" roughness={0.7} />
      </mesh>
      <group ref={seat} position={[0, 3.05, 0]}>
        <group position={[0, -3.05, 0]}>
          {[-0.75, 0.75].flatMap((x) =>
            [-0.25, 0.25].map((z) => (
              <mesh key={`${x}${z}`} position={[x, 1.8, z]}>
                <cylinderGeometry args={[0.012, 0.012, 2.3, 6]} />
                <meshStandardMaterial color="#e9c46a" />
              </mesh>
            )),
          )}
          <mesh position={[0, 0.62, 0]}>
            <boxGeometry args={[1.7, 0.1, 0.7]} />
            <meshStandardMaterial color="#2f8f3a" roughness={0.6} />
          </mesh>
          <mesh position={[0, 0.74, 0]}>
            <boxGeometry args={[1.5, 0.14, 0.6]} />
            <meshStandardMaterial color="#ff5fa2" roughness={0.7} />
          </mesh>
          <Garland {...ropeGarlands} palette={MEHENDI} size={0.8} spacing={0.09} />
        </group>
      </group>
    </group>
  )
}

function Parasol({ position, color }: { position: Vec3; color: string }) {
  return (
    <group position={position}>
      <mesh rotation-x={Math.PI}>
        <coneGeometry args={[0.7, 0.45, 12, 1, true]} />
        <meshStandardMaterial color={color} roughness={0.6} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, 0.5, 0]}>
        <cylinderGeometry args={[0.01, 0.01, 1, 4]} />
        <meshStandardMaterial color="#e9c46a" />
      </mesh>
    </group>
  )
}

function Cushion({ position, color }: { position: Vec3; color: string }) {
  return (
    <mesh position={position} scale={[1, 0.38, 1]}>
      <sphereGeometry args={[0.45, 18, 12]} />
      <meshStandardMaterial color={color} roughness={0.7} />
    </mesh>
  )
}

function PottedPlant({ position }: { position: Vec3 }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.3, 0]}>
        <cylinderGeometry args={[0.3, 0.22, 0.6, 16]} />
        <meshStandardMaterial color="#b5674e" roughness={0.8} />
      </mesh>
      <mesh position={[0, 1.0, 0]}>
        <icosahedronGeometry args={[0.55, 1]} />
        <meshStandardMaterial color="#3f8f3a" roughness={0.8} flatShading />
      </mesh>
    </group>
  )
}

export function MehendiWorld() {
  const C = worlds.mehendi
  const parasols = useMemo(() => {
    const cols = ['#ff5fa2', '#2f8f3a', '#ffb000', '#7b2cbf', '#00a6a6', '#ff8fc0']
    return Array.from({ length: 14 }, (_, i) => ({
      p: at(C, -4 + (i % 5) * 2 + (Math.floor(i / 5) % 2), 4.2 + (i % 3) * 0.3, -3 + Math.floor(i / 5) * 2.6),
      c: cols[i % cols.length],
    }))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  return (
    <group>
      <WorldBase centre={C} seed={5} />
      <Paving centre={C} size={[16, 16]} tint="#eaf2dc" />
      <Canopy centre={C} palette={MEHENDI} poleColor="#2f8f3a" />
      {[-3, -1.5, 0, 1.5, 3].map((x, i) => (
        <Drape key={x} position={at(C, x, 4.2, -4.2)} size={[1.6, 4.2]} color={i % 2 ? '#ff8fc0' : '#3f9f45'} />
      ))}
      <Jhoola position={at(C, 0, 0, -1.6)} />
      {parasols.map((pp, i) => (
        <Parasol key={i} position={pp.p} color={pp.c} />
      ))}
      <Cushion position={at(C, -2.2, 0.18, 0.8)} color="#ff5fa2" />
      <Cushion position={at(C, -1.2, 0.18, 1.6)} color="#2f8f3a" />
      <Cushion position={at(C, 1.3, 0.18, 1.5)} color="#ffb000" />
      <Cushion position={at(C, 2.3, 0.18, 0.7)} color="#7b2cbf" />
      <PottedPlant position={at(C, -4.8, 0, -3.4)} />
      <PottedPlant position={at(C, 4.8, 0, -3.4)} />
      <PottedPlant position={at(C, -5, 0, 2.2)} />
      <PottedPlant position={at(C, 5, 0, 2.2)} />
      <MarigoldPile position={at(C, 0, 0, 2.4)} radius={0.45} palette={MEHENDI} />
      <Sparkles count={60} scale={[10, 5, 10]} position={at(C, 0, 2.5, 0)} size={3} speed={0.3} color="#b8f2a0" />
    </group>
  )
}

/* ── Wedding ─────────────────────────────────────────────────────────────── */

function Mashaal({ position }: { position: Vec3 }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.9, 0]}>
        <cylinderGeometry args={[0.04, 0.05, 1.8, 8]} />
        <meshStandardMaterial color="#c99a3a" metalness={0.7} roughness={0.35} />
      </mesh>
      <mesh position={[0, 1.85, 0]}>
        <cylinderGeometry args={[0.13, 0.07, 0.18, 12]} />
        <meshStandardMaterial color="#c99a3a" metalness={0.7} roughness={0.35} />
      </mesh>
    </group>
  )
}

export function WeddingWorld() {
  const C = worlds.wedding
  const torches = useMemo(() => [...row(at(C, -2.4, 0, 24), at(C, -2.4, 0, 6), 7), ...row(at(C, 2.4, 0, 24), at(C, 2.4, 0, 6), 7)], [C])
  const torchFlames = useMemo(() => torches.map((t) => [t[0], t[1] + 1.95, t[2]] as Vec3), [torches])
  const fireworksOn = useRef(0)
  useFrame(() => {
    if (anim.chapter !== 'wedding') return
    fireworksOn.current = smooth(anim.chapterP, 0.25, 0.45)
  })
  return (
    <group>
      <WorldBase centre={C} seed={7} />
      <Paving centre={at(C, 0, 0, 8)} size={[20, 40]} tint="#e3cfa8" />
      <mesh rotation-x={-Math.PI / 2} position={at(C, 0, 0.04, 15)}>
        <planeGeometry args={[2.8, 22]} />
        <meshStandardMaterial color="#b5301f" roughness={0.9} />
      </mesh>
      <group scale={1.15} position={C}>
        <Mandap position={[0, 0, 0]} lights={1} fire={1} canopy="#c1121f" drape="#ffe1c2" />
      </group>
      <Palace position={at(C, -14, 0, -6)} rotationY={0.7} tint="#c98f62" />
      <Palace position={at(C, 14, 0, -6)} rotationY={-0.7} tint="#b5674e" />
      {torches.map((t, i) => (
        <Mashaal key={i} position={t} />
      ))}
      <DiyaField positions={torchFlames} flamesOnly size={0.09} intensity={3.4} />
      <Fireworks centre={at(C, 0, 0, -38)} area={[50, 16]} height={[9, 20]} on={() => fireworksOn.current} />
    </group>
  )
}
