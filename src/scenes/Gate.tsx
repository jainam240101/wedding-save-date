import { useFrame } from '@react-three/fiber'
import { useControls } from 'leva'
import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { copy, lights, timings, world, type Vec3 } from '../config/scene'
import { Garland } from '../components/Garland'
import { bellGeometry } from '../lib/geometry'
import { medallion, stoneTextures, woodTextures } from '../lib/textures'
import { anim } from '../state/anim'
import { useStore } from '../state/store'

const { doorWidth: DW, doorHeight: DH, wallHalfWidth } = world.gate
const T = 0.12 // door thickness

const brassMat = new THREE.MeshStandardMaterial({ color: '#d9a444', metalness: 1, roughness: 0.28 })

function Door({ side }: { side: -1 | 1 }) {
  const ref = useRef<THREE.Group>(null)
  const wood = woodTextures()
  const mat = useMemo(
    () => new THREE.MeshStandardMaterial({ map: wood.map, bumpMap: wood.bump, bumpScale: 2.2, roughness: 0.62 }),
    [wood],
  )
  const medMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        map: medallion(side < 0 ? copy.gate.doorLeft : copy.gate.doorRight),
        metalness: 0.9,
        roughness: 0.32,
      }),
    [side],
  )
  // brass studs on a grid across the door face
  const studs = useMemo(() => {
    const pts: Vec3[] = []
    for (let r = 0; r < 9; r++)
      for (let c = 0; c < 4; c++) {
        const y = 0.22 + r * 0.375
        if (Math.abs(y - 1.95) < 0.45 && c > 0 && c < 3) continue // leave room for the medallion
        pts.push([(c + 0.5) * (DW / 4) * -side, y, T / 2 + 0.01])
      }
    return pts
  }, [side])

  useFrame(() => {
    // left hinge at x = −DW swings +angle (inward), right hinge mirrors
    if (ref.current) ref.current.rotation.y = -side * anim.doors * THREE.MathUtils.degToRad(104)
  })

  return (
    <group ref={ref} position={[side * DW, 0, 0]}>
      <mesh material={mat} position={[(-side * DW) / 2, DH / 2, 0]} castShadow>
        <boxGeometry args={[DW - 0.01, DH, T]} />
      </mesh>
      <mesh material={medMat} position={[(-side * DW) / 2, 1.95, T / 2 + 0.012]}>
        <circleGeometry args={[0.34, 48]} />
      </mesh>
      {/* ring pull */}
      <mesh material={brassMat} position={[-side * (DW - 0.16), 1.35, T / 2 + 0.05]}>
        <torusGeometry args={[0.07, 0.012, 10, 28]} />
      </mesh>
      {studs.map((p, i) => (
        <mesh key={i} material={brassMat} position={p}>
          <sphereGeometry args={[0.032, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2]} />
        </mesh>
      ))}
    </group>
  )
}

function Bell() {
  const ref = useRef<THREE.Group>(null)
  const clapper = useRef<THREE.Group>(null)
  const geo = useMemo(() => bellGeometry(), [])
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#c99a3a', metalness: 1, roughness: 0.24 }), [])
  const rungAt = useStore((s) => s.rungAt)
  const phase = useStore((s) => s.phase)
  const [bx, by, bz] = world.gate.bellPos

  useFrame(({ clock }) => {
    const g = ref.current
    if (!g) return
    const now = performance.now()
    let a = 0
    if (rungAt) {
      // damped pendulum: A·e^(−t/τ)·sin(ωt)
      const t = (now - rungAt) / 1000
      a = 0.42 * Math.exp(-t / timings.bellDamping) * Math.sin(t * 5.2)
    } else if (phase === 'gate') {
      a = Math.sin(clock.elapsedTime * 1.6) * 0.025 // gentle invitation sway
    }
    g.rotation.x = a
    g.rotation.z = a * 0.25
    if (clapper.current) clapper.current.rotation.x = -a * 0.9 // lags behind the shell
  })

  // chain of links from the lintel down to the crown
  const links = Array.from({ length: 6 }, (_, i) => i)
  return (
    <group position={[bx, by, bz]}>
      <group ref={ref}>
        {links.map((i) => (
          <mesh key={i} material={brassMat} position={[0, 0.08 + (5 - i) * 0.07, 0]} rotation-y={i % 2 ? Math.PI / 2 : 0}>
            <torusGeometry args={[0.03, 0.008, 8, 16]} />
          </mesh>
        ))}
        <mesh material={mat} position={[0, 0.055, 0]} rotation-x={Math.PI / 2}>
          <torusGeometry args={[0.045, 0.014, 10, 24]} />
        </mesh>
        <mesh geometry={geo} material={mat} castShadow />
        <group ref={clapper} position={[0, -0.06, 0]}>
          <mesh material={brassMat} position={[0, -0.18, 0]}>
            <cylinderGeometry args={[0.008, 0.008, 0.36, 8]} />
          </mesh>
          <mesh material={mat} position={[0, -0.39, 0]}>
            <sphereGeometry args={[0.04, 16, 12]} />
          </mesh>
        </group>
      </group>
    </group>
  )
}

/** Stone frame, side walls, toran, doors, bell and the light that spills through. */
export function Gate() {
  const stone = stoneTextures('grey')
  const stoneMat = useMemo(() => {
    const map = stone.map.clone()
    const bump = stone.bump.clone()
    map.repeat.set(4, 1)
    bump.repeat.set(4, 1)
    map.needsUpdate = bump.needsUpdate = true
    return new THREE.MeshStandardMaterial({ map, bumpMap: bump, bumpScale: 3, roughness: 0.9 })
  }, [stone])
  const spill = useRef<THREE.PointLight>(null)
  const front = useRef<THREE.PointLight>(null)
  const t = useControls('Gate', {
    spill: { value: lights.gateSpill.intensity, min: 0, max: 200 },
    frontLamp: { value: 3.2, min: 0, max: 20 },
  })

  useFrame(() => {
    if (spill.current) spill.current.intensity = t.spill * anim.spill
  })

  const lintelY = DH + 0.35
  const toran = useMemo(() => {
    const y = DH + 0.08
    const z = 0.2
    const xs = [-1.5, -0.75, 0, 0.75, 1.5]
    return {
      swags: xs.slice(0, -1).map((x, i) => ({ from: [x, y, z] as Vec3, to: [xs[i + 1], y, z] as Vec3, sag: 0.22 })),
      strands: xs.map((x) => ({ top: [x, y, z + 0.01] as Vec3, length: 0.55 })),
      leaves: Array.from({ length: 15 }, (_, i) => [-1.6 + i * 0.228, y + 0.02, z - 0.03] as Vec3),
    }
  }, [])

  return (
    <group>
      {/* frame: jambs + carved lintel */}
      <mesh material={stoneMat} position={[-DW - 0.3, (DH + 0.7) / 2, 0]}>
        <boxGeometry args={[0.6, DH + 0.7, 0.6]} />
      </mesh>
      <mesh material={stoneMat} position={[DW + 0.3, (DH + 0.7) / 2, 0]}>
        <boxGeometry args={[0.6, DH + 0.7, 0.6]} />
      </mesh>
      <mesh material={stoneMat} position={[0, lintelY, 0]}>
        <boxGeometry args={[2 * DW + 1.6, 0.7, 0.75]} />
      </mesh>
      <mesh material={stoneMat} position={[0, lintelY + 0.55, 0]}>
        <boxGeometry args={[2 * DW + 0.9, 0.4, 0.6]} />
      </mesh>
      {/* courtyard wall either side */}
      {[-1, 1].map((s) => (
        <mesh key={s} material={stoneMat} position={[s * (DW + 0.6 + (wallHalfWidth - DW) / 2), 2.0, -0.1]}>
          <boxGeometry args={[wallHalfWidth - DW, 4.0, 0.5]} />
        </mesh>
      ))}
      {/* threshold step */}
      <mesh material={stoneMat} position={[0, 0.08, 0.45]}>
        <boxGeometry args={[2 * DW + 1.2, 0.16, 0.5]} />
      </mesh>

      <Door side={-1} />
      <Door side={1} />
      <Bell />
      <Garland {...toran} />

      {/* oil lamps on the jambs light the doors from the front */}
      <pointLight ref={front} position={[0, 2.6, 2.2]} color="#ffb267" intensity={t.frontLamp} distance={9} decay={2} />
      {/* warm light behind the doors, ramped up as they open */}
      <pointLight ref={spill} position={[0, 2.2, -1.6]} color={lights.gateSpill.color} intensity={0} distance={16} decay={2} />
    </group>
  )
}
