import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import type { Vec3 } from '../config/scene'
import { smokePuff } from '../lib/textures'

/** Incense smoke: a handful of soft sprites drifting up and fading. */
export function Smoke({ origin, count = 10, height = 1.6 }: { origin: Vec3; count?: number; height?: number }) {
  const group = useRef<THREE.Group>(null)
  const mats = useMemo(
    () =>
      Array.from(
        { length: count },
        () =>
          new THREE.SpriteMaterial({
            map: smokePuff(),
            transparent: true,
            depthWrite: false,
            opacity: 0,
            color: '#d8cfc4',
          }),
      ),
    [count],
  )
  useFrame(({ clock }) => {
    const g = group.current
    if (!g) return
    g.children.forEach((s, i) => {
      const t = (clock.elapsedTime * 0.12 + i / count) % 1
      s.position.set(Math.sin(t * 7 + i) * 0.08 * t, t * height, Math.cos(t * 5 + i) * 0.05 * t)
      const k = 0.08 + t * 0.45
      s.scale.set(k, k * 1.3, 1)
      mats[i].opacity = Math.sin(t * Math.PI) * 0.22
      mats[i].rotation = t * 2 + i
    })
  })
  return (
    <group ref={group} position={origin}>
      {mats.map((m, i) => (
        <sprite key={i} material={m} />
      ))}
    </group>
  )
}
