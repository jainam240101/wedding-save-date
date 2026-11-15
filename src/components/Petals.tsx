import { useFrame, useThree } from '@react-three/fiber'
import { useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { colors } from '../config/scene'
import { petalGeometry } from '../lib/geometry'
import { anim } from '../state/anim'

const MAX = 90 // petals alive at once (falling + resting)
const SPAWN_EVERY = 0.16 // seconds
const DEPTH = 3 // metres in front of the camera
const FADE = 0.8 // seconds for the oldest resting petal to fade away

const geo = petalGeometry(0.05)
const mat = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.6, emissive: '#3a1020', emissiveIntensity: 0.6 })
const PALETTE = [colors.lotus, '#ff8c00', '#ffb627', '#f27aa6', '#ffd1e0']

type Petal = {
  alive: boolean
  state: 'falling' | 'resting' | 'leaving'
  x: number
  y: number
  vy: number
  phase: number
  sway: number
  rest: number // y it settles at (bottom edge + small pile height)
  spin: number
  bornAt: number
  leaveAt: number
  size: number
}

/**
 * A calm petal shower for the date: petals fall from the top of the screen
 * with a gentle flutter, settle along the bottom edge and stay; once the pile
 * is full the oldest resting petal fades out to make room.
 */
export function Petals() {
  const ref = useRef<THREE.InstancedMesh>(null)
  const group = useRef<THREE.Group>(null)
  const { camera, size } = useThree()
  const pool = useMemo<Petal[]>(
    () =>
      Array.from({ length: MAX }, () => ({
        alive: false, state: 'falling', x: 0, y: 0, vy: 0, phase: 0, sway: 0, rest: 0, spin: 0, bornAt: 0, leaveAt: 0, size: 1,
      })),
    [],
  )
  const lastSpawn = useRef(0)
  const seed = useRef(1)
  const rnd = () => ((seed.current = (seed.current * 16807) % 2147483647) / 2147483647)

  useLayoutEffect(() => {
    const c = new THREE.Color()
    for (let i = 0; i < MAX; i++) ref.current!.setColorAt(i, c.set(PALETTE[i % PALETTE.length]))
    ref.current!.instanceColor!.needsUpdate = true
  }, [])

  const m = useMemo(() => new THREE.Matrix4(), [])
  const q = useMemo(() => new THREE.Quaternion(), [])
  const e = useMemo(() => new THREE.Euler(), [])
  const v = useMemo(() => new THREE.Vector3(), [])
  const s = useMemo(() => new THREE.Vector3(), [])

  useFrame(({ clock }, dt) => {
    const g = group.current
    const mesh = ref.current
    if (!g || !mesh) return
    const t = clock.elapsedTime
    const active = performance.now() - anim.petalsAt < 9000 // a shower after the scratch card is revealed

    // the shower lives in camera space, so it frames the date wherever the camera is
    g.position.copy(camera.position)
    g.quaternion.copy(camera.quaternion)
    const persp = camera as THREE.PerspectiveCamera
    const halfH = Math.tan(THREE.MathUtils.degToRad(persp.fov / 2)) * DEPTH
    const halfW = halfH * (size.width / size.height)

    if (active && t - lastSpawn.current > SPAWN_EVERY) {
      lastSpawn.current = t
      let slot = pool.findIndex((p) => !p.alive)
      if (slot < 0) {
        // pile is full: retire the oldest resting petal
        let oldest = -1
        pool.forEach((p, i) => {
          if (p.state === 'resting' && (oldest < 0 || p.bornAt < pool[oldest].bornAt)) oldest = i
        })
        if (oldest >= 0 && pool[oldest].state === 'resting') {
          pool[oldest].state = 'leaving'
          pool[oldest].leaveAt = t
        }
      } else {
        const p = pool[slot]
        Object.assign(p, {
          alive: true,
          state: 'falling',
          x: (rnd() * 2 - 1) * halfW * 0.92,
          y: halfH + 0.1,
          vy: 0.32 + rnd() * 0.18,
          phase: rnd() * Math.PI * 2,
          sway: 0.04 + rnd() * 0.04,
          rest: -halfH + 0.03 + rnd() * 0.1,
          spin: (rnd() - 0.5) * 0.6,
          bornAt: t,
          size: 0.8 + rnd() * 0.5,
        })
      }
    }

    for (let i = 0; i < MAX; i++) {
      const p = pool[i]
      let k = 0
      if (p.alive) {
        if (!active && p.state !== 'leaving') {
          p.state = 'leaving'
          p.leaveAt = t
        }
        if (p.state === 'falling') {
          p.y -= p.vy * dt
          if (p.y <= p.rest) {
            p.y = p.rest
            p.state = 'resting'
          }
        }
        k = p.size
        if (p.state === 'leaving') {
          const f = (t - p.leaveAt) / FADE
          k = p.size * Math.max(0, 1 - f)
          if (f >= 1) p.alive = false
        }
      }
      const falling = p.state === 'falling'
      const age = t - p.bornAt
      // gentle, regular flutter while falling; still once resting
      const sx = falling ? Math.sin(age * 1.6 + p.phase) * p.sway : 0
      e.set(falling ? 0.6 + Math.sin(age * 1.6 + p.phase) * 0.35 : 1.25, p.spin * (falling ? age : 2), falling ? Math.cos(age * 1.6 + p.phase) * 0.4 : 0)
      q.setFromEuler(e)
      v.set(p.x + sx, p.y, -DEPTH)
      m.compose(v, q, s.set(k, k, k))
      mesh.setMatrixAt(i, m)
    }
    mesh.instanceMatrix.needsUpdate = true
    g.visible = active || pool.some((p) => p.alive)
  })

  return (
    <group ref={group}>
      <instancedMesh ref={ref} args={[geo, mat, MAX]} frustumCulled={false} />
    </group>
  )
}
