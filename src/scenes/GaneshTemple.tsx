import { Sparkles } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { useControls } from 'leva'
import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { assets, lights, world, type Vec3 } from '../config/scene'
import { DiyaField, row } from '../components/Diya'
import { Garland } from '../components/Garland'
import { Murti } from '../components/Murti'
import { Smoke } from '../components/Smoke'
import { nagaraTower } from '../lib/geometry'
import { carvedSandstone, radialGlow, stoneTextures } from '../lib/textures'
import { useStore } from '../state/store'

const Z = world.ganesh.shrineZ // shrine centre
const FLOOR = 0.6 // platform height
const IN = { x: 2.2, front: Z + 1.6, back: Z - 2.4, top: FLOOR + 3.4 } // sanctum interior

function useStoneMat(repeat: [number, number], tone: 'grey' | 'sand' = 'grey') {
  const tex = stoneTextures(tone)
  return useMemo(() => {
    const map = tex.map.clone()
    const bump = tex.bump.clone()
    map.repeat.set(...repeat)
    bump.repeat.set(...repeat)
    map.needsUpdate = bump.needsUpdate = true
    return new THREE.MeshStandardMaterial({ map, bumpMap: bump, bumpScale: 3, roughness: 0.88 })
  }, [tex, repeat[0], repeat[1]])
}

function Prabhavali() {
  const ring = useRef<THREE.Group>(null)
  const [mx, my, mz] = world.ganesh.murtiPos
  const c: Vec3 = [mx, my + 0.78, mz - 0.45]
  const flames = useMemo(
    () =>
      Array.from({ length: 19 }, (_, i) => {
        const a = Math.PI * (-0.1 + (i / 18) * 1.2)
        return [Math.cos(a) * 0.98, Math.sin(a) * 0.98, 0.02] as Vec3
      }),
    [],
  )
  const glowMat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        map: radialGlow(),
        color: new THREE.Color('#ff9a3c').multiplyScalar(1.4),
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
      }),
    [],
  )
  useFrame(({ clock }) => {
    if (ring.current) ring.current.rotation.z = Math.sin(clock.elapsedTime * 0.25) * 0.05
  })
  return (
    <group position={c}>
      <mesh material={glowMat} position={[0, 0, -0.05]}>
        <planeGeometry args={[3.4, 3.4]} />
      </mesh>
      <group ref={ring}>
        <mesh>
          <torusGeometry args={[0.98, 0.035, 12, 96, Math.PI * 1.2]} />
          <meshStandardMaterial color="#d9a444" metalness={1} roughness={0.25} />
        </mesh>
        <group rotation-z={-Math.PI * 0.1}>
          <DiyaField positions={flames} flamesOnly size={0.045} intensity={2.4} />
        </group>
      </group>
    </group>
  )
}

/** A carved stone shrine at the end of a diya-lit path, with Ganesha inside. */
export function GaneshTemple() {
  const arrived = useStore((s) => s.arrived)
  const phase = useStore((s) => s.phase)
  const wallMat = useStoneMat([2, 2])
  const floorMat = useStoneMat([3, 3])
  const carved = carvedSandstone()
  const towerMat = useMemo(() => {
    const map = carved.map.clone()
    const bump = carved.bump.clone()
    map.repeat.set(0.5, 0.5)
    bump.repeat.set(0.5, 0.5)
    map.needsUpdate = bump.needsUpdate = true
    return new THREE.MeshStandardMaterial({ map, bumpMap: bump, bumpScale: 4, roughness: 0.85, color: '#b8a48e' })
  }, [carved])
  const tower = useMemo(() => nagaraTower(5.2, 2.1, 0.6), [])

  const t = useControls('Ganesh sanctum', {
    light: { value: lights.sanctum.intensity, min: 0, max: 40 },
    murtiHeight: { value: world.ganesh.murtiHeight, min: 0.6, max: 2.2, step: 0.01 },
  })

  const diyas = useMemo(() => {
    const path: Vec3[] = [...row([-1.45, 0.02, -1.5], [-1.45, 0.02, Z + 4.5], 16), ...row([1.45, 0.02, -1.5], [1.45, 0.02, Z + 4.5], 16)]
    const steps: Vec3[] = row([-1.0, FLOOR + 0.02, IN.front + 1.5], [1.0, FLOOR + 0.02, IN.front + 1.5], 6)
    const inside: Vec3[] = [
      ...row([-1.9, FLOOR + 0.02, IN.front - 0.4], [-1.9, FLOOR + 0.02, IN.back + 0.5], 6),
      ...row([1.9, FLOOR + 0.02, IN.front - 0.4], [1.9, FLOOR + 0.02, IN.back + 0.5], 6),
      ...row([-0.75, FLOOR + 0.37, world.ganesh.murtiPos[2] + 0.62], [0.75, FLOOR + 0.37, world.ganesh.murtiPos[2] + 0.62], 7),
    ]
    return { path, steps, inside }
  }, [])

  const garlands = useMemo(
    () => ({
      swags: [
        { from: [-0.95, IN.top - 0.5, IN.front + 0.18] as Vec3, to: [0, IN.top - 0.5, IN.front + 0.18] as Vec3, sag: 0.35 },
        { from: [0, IN.top - 0.5, IN.front + 0.18] as Vec3, to: [0.95, IN.top - 0.5, IN.front + 0.18] as Vec3, sag: 0.35 },
        { from: [-1.6, IN.top - 0.3, IN.back + 0.25] as Vec3, to: [1.6, IN.top - 0.3, IN.back + 0.25] as Vec3, sag: 0.7 },
      ],
      strands: [
        { top: [-0.95, IN.top - 0.5, IN.front + 0.19] as Vec3, length: 0.7 },
        { top: [0.95, IN.top - 0.5, IN.front + 0.19] as Vec3, length: 0.7 },
      ],
    }),
    [],
  )

  const W = IN.x * 2
  const D = IN.front - IN.back
  const H = IN.top - FLOOR
  const midZ = (IN.front + IN.back) / 2

  return (
    <group>
      {/* path from the gate */}
      <mesh material={floorMat} rotation-x={-Math.PI / 2} position={[0, 0.01, (Z + 4) / 2]}>
        <planeGeometry args={[2.2, Math.abs(Z + 4)]} />
      </mesh>
      <DiyaField positions={diyas.path} />

      {/* plinth + steps */}
      <mesh material={wallMat} position={[0, FLOOR / 2, Z - 0.3]}>
        <boxGeometry args={[W + 3, FLOOR, D + 4]} />
      </mesh>
      {[0, 1, 2].map((i) => (
        <mesh key={i} material={wallMat} position={[0, (i + 1) * (FLOOR / 3) - FLOOR / 6, Z + D / 2 + 1.8 + (2 - i) * 0.32]}>
          <boxGeometry args={[2.4, FLOOR / 3, 0.32]} />
        </mesh>
      ))}

      {/* sanctum walls */}
      <mesh material={wallMat} position={[0, FLOOR + H / 2, IN.back - 0.15]}>
        <boxGeometry args={[W + 0.6, H, 0.3]} />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} material={wallMat} position={[s * (IN.x + 0.15), FLOOR + H / 2, midZ]}>
          <boxGeometry args={[0.3, H, D]} />
        </mesh>
      ))}
      {[-1, 1].map((s) => (
        <mesh key={'f' + s} material={wallMat} position={[s * 1.65, FLOOR + H / 2, IN.front + 0.15]}>
          <boxGeometry args={[1.7, H, 0.3]} />
        </mesh>
      ))}
      <mesh material={wallMat} position={[0, IN.top - 0.3, IN.front + 0.15]}>
        <boxGeometry args={[1.6, 0.6, 0.3]} />
      </mesh>
      <mesh material={wallMat} position={[0, IN.top + 0.15, midZ]}>
        <boxGeometry args={[W + 1, 0.3, D + 0.6]} />
      </mesh>
      <mesh geometry={tower.geometry} material={towerMat} position={[0, IN.top + 0.3, midZ]} />
      <mesh position={[0, IN.top + 0.3 + tower.top, midZ]}>
        <coneGeometry args={[0.18, 0.7, 16]} />
        <meshStandardMaterial color="#d9a444" metalness={1} roughness={0.25} />
      </mesh>

      {/* porch pillars */}
      {[-2.6, -1.3, 1.3, 2.6].map((x) => (
        <group key={x} position={[x, FLOOR, IN.front + 1.1]}>
          <mesh material={wallMat} position={[0, 1.45, 0]}>
            <cylinderGeometry args={[0.16, 0.19, 2.9, 12]} />
          </mesh>
          <mesh material={wallMat} position={[0, 3.0, 0]}>
            <boxGeometry args={[0.5, 0.22, 0.5]} />
          </mesh>
        </group>
      ))}
      <mesh material={wallMat} position={[0, FLOOR + 3.22, IN.front + 0.85]}>
        <boxGeometry args={[6.2, 0.24, 1.0]} />
      </mesh>

      {/* the murti on a lotus pedestal */}
      <mesh material={wallMat} position={[world.ganesh.murtiPos[0], FLOOR + 0.17, world.ganesh.murtiPos[2]]}>
        <cylinderGeometry args={[0.62, 0.72, 0.34, 32]} />
      </mesh>
      <Murti
        url={assets.models.ganesha}
        height={t.murtiHeight}
        position={world.ganesh.murtiPos as unknown as Vec3}
        rotationY={world.ganesh.murtiRotY}
        interactive={arrived && phase !== 'dwarka'}
      />
      <Prabhavali />

      <DiyaField positions={diyas.steps} />
      <DiyaField positions={diyas.inside} />
      <Garland {...garlands} />
      <Smoke origin={[-1.0, FLOOR + 0.3, world.ganesh.murtiPos[2] + 0.5]} />
      <Smoke origin={[1.0, FLOOR + 0.3, world.ganesh.murtiPos[2] + 0.5]} />
      <Sparkles
        count={40}
        scale={[3.6, 2.6, 3]}
        position={[0, FLOOR + 1.5, midZ]}
        size={2.2}
        speed={0.25}
        color="#ffb35c"
        opacity={0.8}
      />

      <pointLight position={[-0.9, FLOOR + 1.0, world.ganesh.murtiPos[2] + 1.4]} color={lights.sanctum.color} intensity={t.light} distance={6} decay={2} />
      <pointLight position={[0.9, FLOOR + 1.3, world.ganesh.murtiPos[2] + 1.2]} color={lights.sanctum.color} intensity={t.light} distance={6} decay={2} />
    </group>
  )
}
