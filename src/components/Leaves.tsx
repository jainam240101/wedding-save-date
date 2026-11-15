import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { assets, sections, world, type Vec3 } from '../config/scene'
import { leafGeometry } from '../lib/geometry'
import { anim } from '../state/anim'
import { OptionalModel, useNormalizedModel } from './Model'

const [RX, , RZ] = world.dwarka.rkPos
const TIER_EDGE_X = 51 // front edge of the tier Radha-Krishna stands on
/** Ground height at x: the tier (y 2) or the step below it (y 1). */
const groundAt = (x: number) => (x >= TIER_EDGE_X ? 2.01 : 1.01)

const FALL = 6.5 // seconds from release to landing
const COUNT = 14
const LEAF_COLOURS = ['#4f7f2a', '#6a9a34', '#3f6b24', '#c9a227', '#d98e1f', '#86a83a']

type Leaf = { from: Vec3; to: Vec3; delay: number; yaw: number; swing: number; speed: number }

function makeLeaves(): Leaf[] {
  let seed = 7
  const r = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
  const out: Leaf[] = []
  while (out.length < COUNT) {
    const x = 49.7 + r() * 3.6
    const z = RZ - 3 + r() * 6
    if (Math.hypot(x - RX, z - RZ) < 1.0) continue // not on the pedestal
    if (world.dwarka.peacocks.some((p) => Math.hypot(x - p.pos[0], z - p.pos[2]) < 0.5)) continue
    const i = out.length
    out.push({
      from: [x - 0.4 + r() * 0.8, 5.5 + r() * 2.5, z - 0.4 + r() * 0.8],
      to: [x, groundAt(x), z],
      delay: i * 0.55 + r() * 0.4,
      yaw: r() * Math.PI * 2,
      swing: 0.25 + r() * 0.25,
      speed: 1.6 + r() * 0.8,
    })
  }
  return out
}

/**
 * Leaves drift down around Radha-Krishna like real leaves (a gentle, decaying
 * side-to-side swing), settle flat on the stone and stay. They begin as the camera
 * approaches Krishna and reset if you scroll back up.
 */
export function Leaves() {
  const leaves = useMemo(makeLeaves, [])
  const geo = useMemo(() => {
    const g = leafGeometry(0.22, 0.065)
    g.scale(1.3, 1.3, 1.3)
    return g
  }, [])
  const mats = useMemo(
    () => LEAF_COLOURS.map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.6, side: THREE.DoubleSide })),
    [],
  )
  const group = useRef<THREE.Group>(null)
  const startedAt = useRef<number | null>(null)

  useFrame(({ clock }) => {
    const g = group.current
    if (!g) return
    if (anim.scroll < sections.leaves[0] - 0.02) startedAt.current = null
    else if (startedAt.current === null && anim.scroll >= sections.leaves[0]) startedAt.current = clock.elapsedTime

    leaves.forEach((f, i) => {
      const o = g.children[i]
      const t = startedAt.current === null ? -1 : clock.elapsedTime - startedAt.current - f.delay
      if (t < 0) {
        o.visible = false
        return
      }
      o.visible = true
      const k = Math.min(1, t / FALL)
      const y = THREE.MathUtils.lerp(f.from[1], f.to[1], 1 - Math.pow(1 - k, 1.5))
      const ph = t * f.speed
      const swing = Math.sin(ph) * f.swing * (1 - k)
      o.position.set(
        THREE.MathUtils.lerp(f.from[0], f.to[0], k) + swing * Math.cos(f.yaw),
        y + Math.abs(Math.cos(ph)) * 0.05 * (1 - k),
        THREE.MathUtils.lerp(f.from[2], f.to[2], k) + swing * Math.sin(f.yaw),
      )
      // rock with the swing while falling; lie flat once landed
      const land = THREE.MathUtils.smoothstep(k, 0.85, 1)
      o.rotation.set(
        THREE.MathUtils.lerp(0.5 + Math.cos(ph) * 0.45, -Math.PI / 2, land),
        f.yaw,
        Math.cos(ph) * 0.6 * (1 - land),
      )
    })
  })

  return (
    <group ref={group}>
      {leaves.map((_, i) => (
        <mesh key={i} geometry={geo} material={mats[i % mats.length]} visible={false} />
      ))}
    </group>
  )
}

/** A real peacock feather resting on the stone at each peacock's feet. */
function FeatherPair() {
  const template = useNormalizedModel(assets.models.peacockFeather, 0.7, { by: 'longest', alignLongestToY: true, envMapIntensity: 1.2 })
  const feathers = useMemo(
    () =>
      world.dwarka.peacocks.map((p, i) => {
        const o = template.clone(true)
        const side = p.pos[2] < RZ ? -1 : 1
        o.position.set(p.pos[0] - 0.55, p.pos[1] + 0.015, p.pos[2] - side * 0.35)
        o.rotation.set(-Math.PI / 2, 0, side * (0.9 + i * 0.2))
        return o
      }),
    [template],
  )
  return (
    <group>
      {feathers.map((o, i) => (
        <primitive key={i} object={o} />
      ))}
    </group>
  )
}

export function LyingFeathers() {
  return (
    <OptionalModel url={assets.models.peacockFeather}>
      <FeatherPair />
    </OptionalModel>
  )
}
