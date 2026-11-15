import { useFrame, useThree } from '@react-three/fiber'
import { useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { colors, sections } from '../config/scene'
import { petalGeometry } from '../lib/geometry'
import { anim } from '../state/anim'

const N = 140
const geo = petalGeometry(0.06)
const mat = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.6, emissive: '#3a1020', emissiveIntensity: 0.6 })
const PALETTE = [colors.lotus, '#ff8c00', '#ffb627', '#f27aa6', '#ffd1e0']

/** A gentle shower of rose and marigold petals in front of the camera when the date appears. */
export function Petals() {
  const ref = useRef<THREE.InstancedMesh>(null)
  const camera = useThree((s) => s.camera)
  const seeds = useMemo(
    () =>
      Array.from({ length: N }, (_, i) => ({
        x: ((i * 0.6180339) % 1) * 2 - 1,
        z: ((i * 0.4142135) % 1) * 2 - 1,
        o: (i * 0.7548776) % 1,
        s: 0.6 + ((i * 0.31) % 1) * 0.8,
      })),
    [],
  )
  useLayoutEffect(() => {
    const c = new THREE.Color()
    for (let i = 0; i < N; i++) ref.current!.setColorAt(i, c.set(PALETTE[i % PALETTE.length]))
    ref.current!.instanceColor!.needsUpdate = true
  }, [])

  const m = useMemo(() => new THREE.Matrix4(), [])
  const q = useMemo(() => new THREE.Quaternion(), [])
  const e = useMemo(() => new THREE.Euler(), [])
  const v = useMemo(() => new THREE.Vector3(), [])
  const fwd = useMemo(() => new THREE.Vector3(), [])
  const amount = useRef(0)

  useFrame(({ clock }, dt) => {
    const g = ref.current
    if (!g) return
    const on = anim.scroll >= sections.date[0] ? 1 : 0
    amount.current = THREE.MathUtils.damp(amount.current, on, 1.2, dt)
    g.visible = amount.current > 0.01
    if (!g.visible) return
    camera.getWorldDirection(fwd)
    const t = clock.elapsedTime
    for (let i = 0; i < N; i++) {
      const s = seeds[i]
      const fall = (t * 0.09 * s.s + s.o) % 1
      v.set(s.x * 3.2 + Math.sin(t * 0.8 + i) * 0.25, 2.4 - fall * 5, s.z * 1.5)
      v.applyQuaternion(camera.quaternion)
      v.add(camera.position).addScaledVector(fwd, 4)
      e.set(t * s.s + i, t * 0.7 * s.s + i * 2, t * 0.5)
      q.setFromEuler(e)
      const k = amount.current * s.s
      m.compose(v, q, new THREE.Vector3(k, k, k))
      g.setMatrixAt(i, m)
    }
    g.instanceMatrix.needsUpdate = true
  })

  return <instancedMesh ref={ref} args={[geo, mat, N]} frustumCulled={false} />
}
