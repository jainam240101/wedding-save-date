import { useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import type { Vec3 } from '../config/scene'
import { catenary, leafGeometry, marigoldGeometry } from '../lib/geometry'

const flowerGeo = marigoldGeometry()
/** lighter flower (80 triangles) for big decorations with thousands of blooms */
const liteGeo = marigoldGeometry(0.045, 1)
const flowerMat = new THREE.MeshStandardMaterial({ roughness: 0.85, metalness: 0 })
const leafGeo = leafGeometry()
const leafMat = new THREE.MeshStandardMaterial({ color: '#2f6b1f', roughness: 0.55, side: THREE.DoubleSide })
const ORANGES = ['#ff8c00', '#ffa31a', '#f97316', '#ffb627', '#ff7a00']

type Swag = { from: Vec3; to: Vec3; sag: number }

/**
 * Marigold swags (catenaries), optional hanging strands and mango leaves.
 * Everything is instanced: two or three draw calls for a whole toran.
 */
export function Garland({
  swags,
  strands = [],
  leaves = [],
  spacing = 0.075,
  palette = ORANGES,
  size = 1,
  lite = false,
}: {
  swags: Swag[]
  /** Vertical strands: top point + length. */
  strands?: { top: Vec3; length: number }[]
  /** Mango leaves hanging from these points. */
  leaves?: Vec3[]
  spacing?: number
  /** flower colours (default: marigold oranges) */
  palette?: readonly string[]
  /** flower size multiplier */
  size?: number
  /** use the lighter flower shape (for walls full of flowers) */
  lite?: boolean
}) {
  const flowers = useMemo(() => {
    const pts: THREE.Vector3[] = []
    for (const s of swags) {
      const a = new THREE.Vector3(...s.from)
      const b = new THREE.Vector3(...s.to)
      const n = Math.max(2, Math.round(a.distanceTo(b) / spacing))
      pts.push(...catenary(a, b, s.sag, n))
    }
    for (const s of strands) {
      const n = Math.round(s.length / spacing)
      for (let i = 0; i <= n; i++) pts.push(new THREE.Vector3(s.top[0], s.top[1] - i * spacing, s.top[2]))
    }
    return pts
  }, [swags, strands, spacing])

  const fRef = useRef<THREE.InstancedMesh>(null)
  const lRef = useRef<THREE.InstancedMesh>(null)

  useLayoutEffect(() => {
    const m = new THREE.Matrix4()
    const q = new THREE.Quaternion()
    const c = new THREE.Color()
    flowers.forEach((p, i) => {
      q.setFromEuler(new THREE.Euler(i * 1.7, i * 2.3, i * 0.9))
      m.compose(p, q, new THREE.Vector3(1, 1, 1).multiplyScalar(size * (0.9 + ((i * 37) % 10) / 40)))
      fRef.current!.setMatrixAt(i, m)
      fRef.current!.setColorAt(i, c.set(palette[i % palette.length]))
    })
    fRef.current!.instanceMatrix.needsUpdate = true
    if (fRef.current!.instanceColor) fRef.current!.instanceColor.needsUpdate = true
    leaves.forEach((p, i) => {
      q.setFromEuler(new THREE.Euler(0.15, (i % 2 ? 0.4 : -0.4), (i % 3 - 1) * 0.12))
      m.compose(new THREE.Vector3(...p), q, new THREE.Vector3(1, 1, 1))
      lRef.current?.setMatrixAt(i, m)
    })
    if (lRef.current) lRef.current.instanceMatrix.needsUpdate = true
  }, [flowers, leaves, palette, size])

  return (
    <group>
      <instancedMesh ref={fRef} args={[lite ? liteGeo : flowerGeo, flowerMat, flowers.length]} />
      {leaves.length > 0 && <instancedMesh ref={lRef} args={[leafGeo, leafMat, leaves.length]} />}
    </group>
  )
}
