import { useMemo } from 'react'
import * as THREE from 'three'
import { worlds, type Vec3 } from '../config/scene'
import { Chhatri, Crenellations, materials, Palace } from '../components/Architecture'
import { DiyaField, row } from '../components/Diya'
import { Garland } from '../components/Garland'

/**
 * The sunlit courtyard where the journey ends and the two family cards appear:
 * two palaces facing each other across a red carpet, a gateway wall at the back
 * with jharokhas and marigold garlands, diyas along the carpet.
 */
export function PalaceCourt() {
  const [cx, , cz] = worlds.palace
  const carpet = useMemo(() => new THREE.MeshStandardMaterial({ color: '#b5301f', roughness: 0.9 }), [])
  const paving = useMemo(() => {
    const m = materials.sandstone('#e3c79a') as THREE.MeshStandardMaterial
    return m
  }, [])

  const garlands = useMemo(() => {
    const y = 4.6
    const z = cz - 15.6
    const xs = [-8, -4, 0, 4, 8]
    return {
      swags: xs.slice(0, -1).map((x, i) => ({ from: [cx + x, y, z] as Vec3, to: [cx + xs[i + 1], y, z] as Vec3, sag: 0.9 })),
      strands: xs.map((x) => ({ top: [cx + x, y, z + 0.02] as Vec3, length: 1.2 })),
    }
  }, [cx, cz])

  const diyas = useMemo(
    () => [...row([cx - 1.6, 0.06, cz + 20], [cx - 1.6, 0.06, cz - 12], 14), ...row([cx + 1.6, 0.06, cz + 20], [cx + 1.6, 0.06, cz - 12], 14)],
    [cx, cz],
  )

  return (
    <group>
      {/* paved court */}
      <mesh material={paving} rotation-x={-Math.PI / 2} position={[cx, 0.02, cz + 2]}>
        <planeGeometry args={[30, 40]} />
      </mesh>
      {/* red carpet down the middle */}
      <mesh material={carpet} rotation-x={-Math.PI / 2} position={[cx, 0.04, cz + 4]}>
        <planeGeometry args={[2.4, 36]} />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} rotation-x={-Math.PI / 2} position={[cx + s * 1.3, 0.045, cz + 4]}>
          <planeGeometry args={[0.18, 36]} />
          <meshStandardMaterial color="#e9c46a" roughness={0.6} />
        </mesh>
      ))}

      <Palace position={[cx - 10, 0, cz + 2]} rotationY={Math.PI / 2} tint="#c98f62" />
      <Palace position={[cx + 10, 0, cz + 2]} rotationY={-Math.PI / 2} tint="#b5674e" />

      {/* gateway wall at the back with a central arch and two jharokhas */}
      <group position={[cx, 0, cz - 16]}>
        <mesh material={materials.sandstone('#c99a6e')} position={[0, 3, 0]}>
          <boxGeometry args={[22, 6, 1.2]} />
        </mesh>
        <mesh position={[0, 1.9, 0.62]}>
          <planeGeometry args={[3.2, 3.8]} />
          <meshStandardMaterial color="#f2c46d" emissive="#ffb347" emissiveIntensity={0.5} roughness={0.8} />
        </mesh>
        {[-5, 5].map((x) => (
          <group key={x} position={[x, 3.6, 0.9]}>
            <mesh material={materials.cream()}>
              <boxGeometry args={[2.2, 2.2, 0.8]} />
            </mesh>
            <mesh position={[0, 0, 0.41]}>
              <planeGeometry args={[1.3, 1.5]} />
              <meshStandardMaterial color="#f2b85a" emissive="#ff9a3c" emissiveIntensity={0.6} />
            </mesh>
            <mesh material={materials.cream()} position={[0, 1.4, 0]}>
              <coneGeometry args={[1.5, 0.7, 4]} />
            </mesh>
          </group>
        ))}
        <Crenellations width={22} position={[0, 6.3, 0.3]} />
        <Chhatri position={[-10.4, 6, 0]} scale={1.2} />
        <Chhatri position={[10.4, 6, 0]} scale={1.2} />
      </group>
      <Garland {...garlands} />
      <DiyaField positions={diyas} scale={1.3} />
    </group>
  )
}
