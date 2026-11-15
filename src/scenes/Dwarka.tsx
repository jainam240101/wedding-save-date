import { Sparkles } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { useControls } from 'leva'
import { Suspense, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { assets, lights, rise, world, type Vec3 } from '../config/scene'
import { anim } from '../state/anim'
import { DiyaField, row } from '../components/Diya'
import { Flag } from '../components/Flag'
import { Murti } from '../components/Murti'
import { Petals } from '../components/Petals'
import { Water } from '../components/Water'
import { amalakaGeometry, kalashGeometry, nagaraTower, samvaranaGeometry } from '../lib/geometry'
import { carvedSandstone, featherTexture, stoneTextures, windowGlow } from '../lib/textures'
import { useStore } from '../state/store'

const [CX, , CZ] = world.dwarka.templePos
const TOP = 3 // top of the stepped jagati
const MANDAPA = { x: CX - 5, half: 4.5, floors: 3, floorH: 3.2 }
const SANCTUM = { x: CX + 5.5, half: 4.5, h: 7 }
const SHIKHARA = { h: 22, half: 4.6 }

function useSandstone(repeat: number, tint = '#d9bf9c') {
  const tex = carvedSandstone()
  return useMemo(() => {
    const map = tex.map.clone()
    const bump = tex.bump.clone()
    map.repeat.set(repeat, repeat)
    bump.repeat.set(repeat, repeat)
    map.needsUpdate = bump.needsUpdate = true
    return new THREE.MeshStandardMaterial({ map, bumpMap: bump, bumpScale: 5, roughness: 0.82, color: tint })
  }, [tex, repeat, tint])
}

function usePlainStone(repeat: [number, number]) {
  const tex = stoneTextures('sand')
  return useMemo(() => {
    const map = tex.map.clone()
    const bump = tex.bump.clone()
    map.repeat.set(...repeat)
    bump.repeat.set(...repeat)
    map.needsUpdate = bump.needsUpdate = true
    return new THREE.MeshStandardMaterial({ map, bumpMap: bump, bumpScale: 3, roughness: 0.9, color: '#c9a77e' })
  }, [tex, repeat[0], repeat[1]])
}

/** Walls whose windows glow warm from inside. */
function useGlowWallMat() {
  const sand = carvedSandstone()
  return useMemo(() => {
    const em = windowGlow()
    return new THREE.MeshStandardMaterial({
      map: sand.map,
      bumpMap: sand.bump,
      bumpScale: 4,
      emissiveMap: em,
      emissive: new THREE.Color('#ffffff'),
      emissiveIntensity: 2.2,
      roughness: 0.85,
      color: '#d6ad7c',
    })
  }, [sand])
}

const gold = new THREE.MeshStandardMaterial({ color: '#e0ad4a', metalness: 1, roughness: 0.22 })

function Mandapa() {
  const stone = useSandstone(0.35)
  const glow = useGlowWallMat()
  const pillarGeo = useMemo(() => new THREE.CylinderGeometry(0.2, 0.24, MANDAPA.floorH - 0.35, 10), [])
  const roof = useMemo(() => samvaranaGeometry(MANDAPA.half + 0.2, 6.2, 8), [])
  const pillars = useMemo(() => {
    const pts: [number, number][] = []
    const n = 5
    for (let i = 0; i < n; i++) {
      const t = -MANDAPA.half + (i / (n - 1)) * MANDAPA.half * 2
      pts.push([t, -MANDAPA.half], [t, MANDAPA.half])
      if (i > 0 && i < n - 1) pts.push([-MANDAPA.half, t], [MANDAPA.half, t])
    }
    return pts
  }, [])
  return (
    <group position={[MANDAPA.x, TOP, CZ]}>
      {Array.from({ length: MANDAPA.floors }, (_, f) => {
        const y = f * MANDAPA.floorH
        const shrink = 1 - f * 0.08
        return (
          <group key={f} position={[0, y, 0]} scale={[shrink, 1, shrink]}>
            <mesh material={stone} position={[0, 0.17, 0]}>
              <boxGeometry args={[MANDAPA.half * 2 + 0.8, 0.35, MANDAPA.half * 2 + 0.8]} />
            </mesh>
            <mesh material={glow} position={[0, MANDAPA.floorH / 2, 0]}>
              <boxGeometry args={[MANDAPA.half * 1.5, MANDAPA.floorH - 0.35, MANDAPA.half * 1.5]} />
            </mesh>
            {pillars.map(([x, z], i) => (
              <mesh key={i} geometry={pillarGeo} material={stone} position={[x, MANDAPA.floorH / 2 + 0.1, z]} />
            ))}
            {/* chhajja: projecting eave */}
            <mesh material={stone} position={[0, MANDAPA.floorH - 0.05, 0]}>
              <boxGeometry args={[MANDAPA.half * 2 + 1.2, 0.18, MANDAPA.half * 2 + 1.2]} />
            </mesh>
          </group>
        )
      })}
      <mesh geometry={roof} material={stone} position={[0, MANDAPA.floors * MANDAPA.floorH, 0]} />
      <mesh geometry={useMemo(() => kalashGeometry(1.1), [])} material={gold} position={[0, MANDAPA.floors * MANDAPA.floorH + 6.2 + (MANDAPA.half + 0.2) * 0.34, 0]} />
    </group>
  )
}

function MainShrine() {
  const stone = useSandstone(0.22)
  const glow = useGlowWallMat()
  const tower = useMemo(() => nagaraTower(SHIKHARA.h, SHIKHARA.half, 1), [])
  const kalash = useMemo(() => kalashGeometry(2.2), [])
  const baseY = TOP + SANCTUM.h
  const kalashY = baseY + tower.top
  return (
    <group position={[SANCTUM.x, 0, CZ]}>
      <mesh material={glow} position={[0, TOP + SANCTUM.h / 2, 0]}>
        <boxGeometry args={[SANCTUM.half * 2, SANCTUM.h, SANCTUM.half * 2]} />
      </mesh>
      <mesh material={stone} position={[0, baseY - 0.1, 0]}>
        <boxGeometry args={[SANCTUM.half * 2 + 1, 0.4, SANCTUM.half * 2 + 1]} />
      </mesh>
      <mesh geometry={tower.geometry} material={stone} position={[0, baseY, 0]} />
      <mesh geometry={kalash} material={gold} position={[0, kalashY, 0]} />
      <Flag position={[0.12, kalashY + 2.2 + 2.8, 0]} />
    </group>
  )
}

function SmallShrine({ position, scale = 1 }: { position: Vec3; scale?: number }) {
  const stone = useSandstone(0.5)
  const glow = useGlowWallMat()
  const tower = useMemo(() => nagaraTower(5.5, 1.35, 0.5), [])
  const am = useMemo(() => amalakaGeometry(0.4), [])
  return (
    <group position={position} scale={scale}>
      <mesh material={glow} position={[0, 1.3, 0]}>
        <boxGeometry args={[2.6, 2.6, 2.6]} />
      </mesh>
      <mesh geometry={tower.geometry} material={stone} position={[0, 2.6, 0]} />
      <mesh geometry={am} material={gold} position={[0, 2.6 + tower.top + 0.2, 0]} />
    </group>
  )
}

function Feathers() {
  const group = useRef<THREE.Group>(null)
  const mat = useMemo(
    () => new THREE.MeshStandardMaterial({ map: featherTexture(), alphaTest: 0.08, transparent: true, side: THREE.DoubleSide, roughness: 0.5, metalness: 0.2, emissive: '#0d3a3a' }),
    [],
  )
  const [rx, ry, rz] = world.dwarka.rkPos
  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    group.current?.children.forEach((c, i) => {
      const a = t * 0.12 + i * 1.3
      c.position.set(rx - 1.0 + Math.cos(a) * 0.4, ry + 0.8 + ((t * 0.08 + i * 0.27) % 1) * 1.6, rz + Math.sin(a * 1.3) * (1.3 + i * 0.2))
      c.rotation.set(Math.sin(t * 0.6 + i) * 0.5, t * 0.3 + i, Math.sin(t * 0.4 + i * 2) * 0.6)
    })
  })
  return (
    <group ref={group}>
      {[0, 1, 2, 3].map((i) => (
        <mesh key={i} material={mat}>
          <planeGeometry args={[0.16, 0.62]} />
        </mesh>
      ))}
    </group>
  )
}

/**
 * Everything that belongs to the temple rises out of the sea together,
 * driven by scroll (anim.rise). It starts fully submerged under the opaque water.
 */
function RisingTemple({ children }: { children: React.ReactNode }) {
  const ref = useRef<THREE.Group>(null)
  useFrame(({ clock }) => {
    const g = ref.current
    if (!g) return
    const r = anim.rise
    g.position.y = -rise.depth * (1 - r)
    g.visible = r > 0.001
    // a slight sway while it forces its way up, settling to perfectly still
    const sway = Math.sin(Math.PI * r) * 0.012
    g.rotation.z = Math.sin(clock.elapsedTime * 1.3) * sway
    g.rotation.x = Math.cos(clock.elapsedTime * 1.1) * sway * 0.6
  })
  return <group ref={ref}>{children}</group>
}

/** Mist and spray thrown up around the base while the temple rises. */
function Spray() {
  const ref = useRef<THREE.Group>(null)
  useFrame(() => {
    const g = ref.current
    if (!g) return
    const k = Math.sin(Math.PI * anim.rise) * (anim.rise < 1 ? 1 : 0)
    g.visible = k > 0.02
    g.scale.set(1, 0.4 + k * 0.8, 1)
  })
  return (
    <group ref={ref} position={[CX, 2, CZ]}>
      <Sparkles count={160} scale={[34, 6, 26]} size={6} speed={1.6} color="#e8eef8" opacity={0.9} noise={2} />
      <Sparkles count={60} scale={[30, 3, 22]} position={[0, -1, 0]} size={12} speed={0.8} color="#b9c7dc" opacity={0.5} />
    </group>
  )
}

/** Dwarka by the sea: stepped jagati, multi-storey mandapa, nagara shikhara, flag, Radha-Krishna. */
export function Dwarka() {
  const arrived = useStore((s) => s.arrived)
  const tierMat = usePlainStone([6, 4])
  const groundMat = useMemo(() => {
    const tex = stoneTextures('grey')
    const map = tex.map.clone()
    map.repeat.set(110, 220)
    map.needsUpdate = true
    return new THREE.MeshStandardMaterial({ map, roughness: 0.95, color: '#6b6158' })
  }, [])
  const t = useControls('Dwarka lights', {
    uplight: { value: lights.templeUplight.intensity, min: 0, max: 5000 },
    shikhara: { value: 900, min: 0, max: 4000 },
    rk: { value: lights.rkLight.intensity, min: 0, max: 60 },
  })

  const [rx, ry, rz] = world.dwarka.rkPos
  const floating = useMemo(() => {
    const pts: Vec3[] = []
    for (let i = 0; i < 38; i++) {
      const a = (i * 0.6180339) % 1
      const b = (i * 0.4142135) % 1
      pts.push([33 + a * 15, -0.2, CZ - 11 + b * 22])
    }
    return pts
  }, [])
  const ghatDiyas = useMemo(
    () => [
      ...row([CX - 15 + 0.4, 1.02, CZ - 10], [CX - 15 + 0.4, 1.02, CZ + 10], 22),
      ...row([CX - 13 + 0.4, 2.02, CZ - 8], [CX - 13 + 0.4, 2.02, CZ + 8], 16).filter(([, , z]) => Math.abs(z - rz) > 1.3),
      ...row([rx + 0.75, ry + 0.02, rz - 0.9], [rx + 0.75, ry + 0.02, rz + 0.9], 5),
    ],
    [rx, ry, rz],
  )

  const shore = world.dwarka.shoreX
  return (
    <group>
      {/* land the Ganesh shrine stands on, ending at a stone ghat */}
      <mesh material={groundMat} rotation-x={-Math.PI / 2} position={[(shore - 420) / 2, 0, -26]}>
        <planeGeometry args={[shore + 420, 900]} />
      </mesh>
      <mesh material={tierMat} position={[shore - 0.4, -0.15, -40]}>
        <boxGeometry args={[0.8, 0.5, 260]} />
      </mesh>

      <Water
        lights={[
          { pos: [CX + 2, 9, CZ], color: '#ffb35c', rises: true },
          { pos: [rx, ry + 0.6, rz], color: '#ff9a3c', rises: true },
          { pos: [SANCTUM.x, 30, CZ], color: '#ffcf7a', rises: true },
        ]}
        moonDir={lights.moon.pos}
      />

      <RisingTemple>
      {/* stepped jagati */}
      {[
        [30, 22],
        [26, 18],
        [22, 14],
      ].map(([lx, lz], i) => (
        <mesh key={i} material={tierMat} position={[CX, i - 0.25 + 0.625, CZ]}>
          <boxGeometry args={[lx, 1.25, lz]} />
        </mesh>
      ))}

      <Mandapa />
      <MainShrine />
      {(
        [
          [CX - 11.5, 2, CZ - 7.5],
          [CX - 11.5, 2, CZ + 7.5],
          [CX + 11.5, 2, CZ - 7.5],
          [CX + 11.5, 2, CZ + 7.5],
        ] as Vec3[]
      ).map((p, i) => (
        <SmallShrine key={i} position={p} scale={0.85} />
      ))}

      {/* Radha-Krishna on a lotus pedestal in front of the temple */}
      <mesh material={tierMat} position={[rx, ry - 0.25, rz]}>
        <cylinderGeometry args={[0.75, 0.85, 0.5, 32]} />
      </mesh>
      {arrived && (
        <Suspense fallback={null}>
          <Murti url={assets.models.radhaKrishna} height={world.dwarka.rkHeight} position={[rx, ry, rz]} rotationY={world.dwarka.rkRotY} paint />
        </Suspense>
      )}
      <Feathers />
      <Sparkles count={50} scale={[6, 4, 6]} position={[rx, ry + 2, rz]} size={2.5} speed={0.2} color="#ffc36b" />

      <DiyaField positions={ghatDiyas} scale={1.4} />
      </RisingTemple>
      <Spray />
      <DiyaField positions={floating} bob scale={1.6} />
      <Petals />

      <pointLight position={[40, 10, CZ + 2]} color={lights.templeUplight.color} intensity={t.uplight} distance={80} decay={2} />
      <pointLight position={[58, 24, CZ + 12]} color="#ffd9b0" intensity={t.shikhara} distance={60} decay={2} />
      <pointLight position={[rx - 2.2, ry + 1.4, rz + 1.5]} color={lights.rkLight.color} intensity={t.rk} distance={8} decay={2} />
    </group>
  )
}
