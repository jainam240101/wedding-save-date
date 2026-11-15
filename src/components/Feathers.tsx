import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { assets, sections, world, type Vec3 } from '../config/scene'
import { featherTexture } from '../lib/textures'
import { anim } from '../state/anim'
import { OptionalModel, useNormalizedModel } from './Model'

const LENGTH = 0.62
const [RX, , RZ] = world.dwarka.rkPos
const GROUND = 2.01 // top of the tier Radha-Krishna stands on

/** Where each feather starts, where it lands, and when it lets go (seconds after the trigger). */
const FEATHERS: { from: Vec3; to: Vec3; delay: number; yaw: number }[] = [
  { from: [RX - 0.6, 6.2, RZ + 1.4], to: [RX - 0.55, GROUND, RZ + 1.0], delay: 0, yaw: 0.6 },
  { from: [RX - 0.9, 6.8, RZ - 1.4], to: [RX - 0.45, GROUND, RZ - 1.0], delay: 1.6, yaw: -0.9 },
  { from: [RX - 1.2, 7.4, RZ + 0.3], to: [RX - 0.7, GROUND, RZ + 0.55], delay: 3.1, yaw: 2.2 },
]
const FALL = 7.5 // seconds from release to landing

/**
 * Peacock feathers drift down like real feathers (a slow, decaying side-to-side swing),
 * settle on the stone in front of Radha-Krishna and stay there.
 * They start when the camera approaches Krishna and reset if you scroll back.
 */
function FallingFeathers({ make }: { make: () => THREE.Object3D }) {
  const group = useRef<THREE.Group>(null)
  const objs = useMemo(() => FEATHERS.map(() => make()), [make])
  const startedAt = useRef<number | null>(null)

  useFrame(({ clock }) => {
    const g = group.current
    if (!g) return
    if (anim.scroll < sections.feathers[0] - 0.02) startedAt.current = null
    else if (startedAt.current === null && anim.scroll >= sections.feathers[0]) startedAt.current = clock.elapsedTime

    FEATHERS.forEach((f, i) => {
      const o = objs[i]
      const t = startedAt.current === null ? -1 : clock.elapsedTime - startedAt.current - f.delay
      if (t < 0) {
        o.visible = false
        return
      }
      o.visible = true
      const k = Math.min(1, t / FALL)
      // ease the descent: falls a little faster mid-way, slows to land softly
      const y = THREE.MathUtils.lerp(f.from[1], f.to[1], 1 - Math.pow(1 - k, 1.6))
      const swingAmp = 0.45 * (1 - k)
      const ph = t * 1.9
      const swing = Math.sin(ph) * swingAmp
      o.position.set(
        THREE.MathUtils.lerp(f.from[0], f.to[0], k) + swing * Math.cos(f.yaw),
        y + Math.abs(Math.cos(ph)) * 0.08 * (1 - k), // rises slightly at each end of the swing
        THREE.MathUtils.lerp(f.from[2], f.to[2], k) + swing * Math.sin(f.yaw),
      )
      // tilt into the swing while falling; lie flat once landed
      const land = THREE.MathUtils.smoothstep(k, 0.82, 1)
      o.rotation.set(
        THREE.MathUtils.lerp(0.35 + Math.cos(ph) * 0.35 * (1 - k), -Math.PI / 2, land),
        f.yaw,
        Math.cos(ph) * 0.5 * (1 - k),
      )
    })
  })

  return (
    <group ref={group}>
      {objs.map((o, i) => (
        <primitive key={i} object={o} />
      ))}
    </group>
  )
}

function GlbFeathers() {
  const template = useNormalizedModel(assets.models.peacockFeather, LENGTH, { by: 'longest', alignLongestToY: true, envMapIntensity: 1.3 })
  const make = useMemo(() => () => template.clone(true), [template])
  return <FallingFeathers make={make} />
}

function PlaneFeathers() {
  const make = useMemo(() => {
    const geo = new THREE.PlaneGeometry(0.16, LENGTH)
    geo.translate(0, LENGTH / 2, 0)
    const mat = new THREE.MeshStandardMaterial({
      map: featherTexture(),
      alphaTest: 0.08,
      transparent: true,
      side: THREE.DoubleSide,
      roughness: 0.5,
      metalness: 0.2,
      emissive: '#0d3a3a',
    })
    return () => new THREE.Mesh(geo, mat)
  }, [])
  return <FallingFeathers make={make} />
}

/** Uses public/models/peacock-feather.glb if present, otherwise a painted feather. */
export function Feathers() {
  return (
    <OptionalModel url={assets.models.peacockFeather} fallback={<PlaneFeathers />}>
      <GlbFeathers />
    </OptionalModel>
  )
}
