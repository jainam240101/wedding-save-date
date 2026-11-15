import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { copy, sections } from '../config/scene'
import { flagTexture } from '../lib/textures'
import { anim } from '../state/anim'

const W = 3.4
const H = 2.0

/**
 * The dhwaja: a vertex-animated cloth pinned to the pole on its left edge.
 * Unfurls (scales out from the pole) as the camera climbs to it.
 */
export function Flag({ position }: { position: [number, number, number] }) {
  const mesh = useRef<THREE.Mesh>(null)
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(W, H, 28, 12)
    g.translate(W / 2, -H / 2, 0)
    // taper into a pennant toward the free end
    const pos = g.attributes.position
    for (let i = 0; i < pos.count; i++) {
      const u = pos.getX(i) / W
      pos.setY(i, pos.getY(i) * (1 - u * 0.45) - u * 0.15)
    }
    g.userData.base = Float32Array.from(pos.array as Float32Array)
    return g
  }, [])
  const mat = useMemo(() => {
    const map = flagTexture(copy.dwarka.flag)
    return new THREE.MeshStandardMaterial({
      map,
      emissiveMap: map,
      emissive: new THREE.Color('#ffffff'),
      emissiveIntensity: 0.4,
      side: THREE.DoubleSide,
      roughness: 0.7,
    })
  }, [])

  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    const base = geo.userData.base as Float32Array
    const pos = geo.attributes.position as THREE.BufferAttribute
    const arr = pos.array as Float32Array
    for (let i = 0; i < pos.count; i++) {
      const x = base[i * 3]
      const y = base[i * 3 + 1]
      const u = x / W
      arr[i * 3 + 2] =
        u * (Math.sin(x * 2.2 - t * 5.5 + y * 0.6) * 0.32 + Math.sin(x * 4.1 - t * 8.3) * 0.08)
      arr[i * 3 + 1] = y - u * u * 0.25 * (1 + Math.sin(t * 1.7) * 0.3)
    }
    pos.needsUpdate = true
    geo.computeVertexNormals()

    const [a, b] = sections.flagUnfurl
    const k = THREE.MathUtils.smoothstep(anim.scroll, a, b)
    if (mesh.current) mesh.current.scale.set(0.12 + 0.88 * k, 0.35 + 0.65 * k, 1)
  })

  return (
    <group position={position}>
      <mesh>
        <cylinderGeometry args={[0.06, 0.08, 5.6, 10]} />
        <meshStandardMaterial color="#d9a444" metalness={1} roughness={0.3} />
      </mesh>
      <mesh ref={mesh} geometry={geo} material={mat} position={[0.05, 2.7, 0]} />
    </group>
  )
}
