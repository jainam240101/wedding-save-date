import { useFrame } from '@react-three/fiber'
import { useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import type { Vec3 } from '../config/scene'
import { kalashGeometry } from '../lib/geometry'
import { radialGlow, stoneTextures, windowGlow } from '../lib/textures'
import { useFlameMaterial } from './Diya'
import { Garland } from './Garland'

/* ──────────────────────────────────────────────────────────────────────────
 * Shared building blocks for the courtyard, Our Story and the functions:
 * palaces with chhatris, a mandap, the sacred fire, fireworks, glowing figures.
 * ────────────────────────────────────────────────────────────────────────── */

/** A value that may change every frame: a plain number or a getter read in useFrame. */
export type Live = number | (() => number)
const read = (v: Live) => (typeof v === 'function' ? v() : v)

const cache = new Map<string, THREE.Material>()
function mat(key: string, make: () => THREE.Material) {
  if (!cache.has(key)) cache.set(key, make())
  return cache.get(key)!
}

export const materials = {
  sandstone: (tint = '#d7a77a') =>
    mat('sand-' + tint, () => {
      const t = stoneTextures('sand')
      const map = t.map.clone()
      const bump = t.bump.clone()
      map.repeat.set(0.5, 0.5)
      bump.repeat.set(0.5, 0.5)
      map.needsUpdate = bump.needsUpdate = true
      return new THREE.MeshStandardMaterial({ map, bumpMap: bump, bumpScale: 1.5, roughness: 0.85, color: tint })
    }),
  cream: () => mat('cream', () => new THREE.MeshStandardMaterial({ color: '#efe3cf', roughness: 0.6 })),
  gold: () => mat('gold', () => new THREE.MeshStandardMaterial({ color: '#d9a444', metalness: 0.9, roughness: 0.32 })),
  windows: (tint: string) =>
    mat('win-' + tint, () => {
      const em = windowGlow()
      return new THREE.MeshStandardMaterial({ color: tint, roughness: 0.85, emissiveMap: em, emissive: '#ffffff', emissiveIntensity: 0.9 })
    }),
}

/** A rooftop pavilion: four slim pillars, a bulb dome and a gold finial. */
export function Chhatri({ position, scale = 1 }: { position: Vec3; scale?: number }) {
  const dome = useMemo(() => {
    const pts: [number, number][] = [[0, 0], [0.62, 0], [0.66, 0.12], [0.6, 0.35], [0.45, 0.6], [0.22, 0.82], [0.06, 0.95], [0, 1]]
    return new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), 28)
  }, [])
  const finial = useMemo(() => kalashGeometry(0.35), [])
  return (
    <group position={position} scale={scale}>
      {[-1, 1].flatMap((sx) =>
        [-1, 1].map((sz) => (
          <mesh key={`${sx}${sz}`} material={materials.cream()} position={[sx * 0.48, 0.55, sz * 0.48]}>
            <cylinderGeometry args={[0.06, 0.07, 1.1, 8]} />
          </mesh>
        )),
      )}
      <mesh material={materials.cream()} position={[0, 1.15, 0]}>
        <boxGeometry args={[1.35, 0.12, 1.35]} />
      </mesh>
      <mesh geometry={dome} material={materials.cream()} position={[0, 1.2, 0]} />
      <mesh geometry={finial} material={materials.gold()} position={[0, 2.18, 0]} />
    </group>
  )
}

/** A row of merlons along the top of a wall. */
export function Crenellations({ width, position, step = 0.9 }: { width: number; position: Vec3; step?: number }) {
  const ref = useRef<THREE.InstancedMesh>(null)
  const n = Math.max(2, Math.floor(width / step))
  useLayoutEffect(() => {
    const m = new THREE.Matrix4()
    for (let i = 0; i < n; i++) {
      m.makeTranslation(-width / 2 + step * 0.5 + i * (width / n), 0, 0)
      ref.current!.setMatrixAt(i, m)
    }
    ref.current!.instanceMatrix.needsUpdate = true
  }, [n, width, step])
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, n]} position={position}>
      <boxGeometry args={[step * 0.55, 0.55, 0.45]} />
      <meshStandardMaterial color="#c98f62" roughness={0.85} />
    </instancedMesh>
  )
}

/**
 * A small Rajasthani-style palace: a two-storey block with glowing arched windows,
 * crenellated parapets, chhatris on the corners and a marigold toran on the front.
 * Faces +z (rotate the group to aim it).
 */
export function Palace({
  position,
  rotationY = 0,
  tint = '#c98f62',
  scale = 1,
}: {
  position: Vec3
  rotationY?: number
  tint?: string
  scale?: number
}) {
  const W = 8
  const D = 6
  const H = 4.2
  const swags = useMemo(() => {
    const y = H - 0.4
    const z = D / 2 + 0.12
    const xs = [-3.4, -1.7, 0, 1.7, 3.4]
    return xs.slice(0, -1).map((x, i) => ({ from: [x, y, z] as Vec3, to: [xs[i + 1], y, z] as Vec3, sag: 0.4 }))
  }, [])
  return (
    <group position={position} rotation-y={rotationY} scale={scale}>
      {/* lower storey with arched, lit windows */}
      <mesh material={materials.windows(tint)} position={[0, H / 2, 0]}>
        <boxGeometry args={[W, H, D]} />
      </mesh>
      <mesh material={materials.sandstone(tint)} position={[0, H + 0.12, 0]}>
        <boxGeometry args={[W + 0.4, 0.24, D + 0.4]} />
      </mesh>
      <Crenellations width={W} position={[0, H + 0.5, D / 2]} />
      {/* upper storey, set back */}
      <mesh material={materials.windows(tint)} position={[0, H + 1.7, -0.6]}>
        <boxGeometry args={[W * 0.55, 3, D * 0.6]} />
      </mesh>
      <mesh material={materials.sandstone(tint)} position={[0, H + 3.28, -0.6]}>
        <boxGeometry args={[W * 0.55 + 0.4, 0.2, D * 0.6 + 0.4]} />
      </mesh>
      {/* doorway with steps */}
      <mesh position={[0, 1.2, D / 2 + 0.01]}>
        <planeGeometry args={[1.4, 2.4]} />
        <meshStandardMaterial color="#3a1c0c" roughness={0.9} />
      </mesh>
      {[0, 1, 2].map((i) => (
        <mesh key={i} material={materials.sandstone(tint)} position={[0, 0.1 + i * 0.2 - 0.1, D / 2 + 0.6 - i * 0.25]}>
          <boxGeometry args={[2.4 - i * 0.3, 0.2, 0.5]} />
        </mesh>
      ))}
      <Chhatri position={[-W / 2 + 0.6, H + 0.24, D / 2 - 0.6]} />
      <Chhatri position={[W / 2 - 0.6, H + 0.24, D / 2 - 0.6]} />
      <Chhatri position={[0, H + 3.38, -0.6]} scale={1.25} />
      <Garland swags={swags} />
    </group>
  )
}

/**
 * Big flickering fire for a havan kund: a cluster of flame billboards + light + sparks.
 * `ignite` (0…1, optional) animates the fire catching: a smoulder, then the flames leap up
 * past full height in a flash of light and sparks, and settle.
 */
export function SacredFire({ position, intensity = 1, size = 0.32, ignite = 1 }: { position: Vec3; intensity?: Live; size?: number; ignite?: Live }) {
  const mat = useFlameMaterial(size, 3.2)
  const flames = useRef<THREE.InstancedMesh>(null)
  const light = useRef<THREE.PointLight>(null)
  const sparks = useRef<THREE.Points>(null)
  const flash = useRef<THREE.Sprite>(null)
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(1, 1)
    g.translate(0, 0.5, 0)
    g.setAttribute('aSeed', new THREE.InstancedBufferAttribute(new Float32Array([0.1, 0.4, 0.7, 0.25, 0.85, 0.55]), 1))
    return g
  }, [])
  const offsets: Vec3[] = [[0, 0, 0], [0.12, 0, 0.05], [-0.12, 0, -0.04], [0.05, 0, -0.12], [-0.06, 0, 0.12], [0, 0.05, 0]]
  const m = useMemo(() => new THREE.Matrix4(), [])
  const placeFlames = (g: number, t: number) => {
    offsets.forEach((o, i) => {
      // flames catch one after another, the centre one last and tallest
      const own = g * THREE.MathUtils.smoothstep(g, i * 0.04, i * 0.04 + 0.15)
      const lick = g === 1 ? 1 : 1 + 0.12 * Math.sin(t * 11 + i * 2.1)
      const sx = (i === 5 ? 1.4 : 1) * own * lick
      const sy = (i === 5 ? 1.5 : 1) * own * lick
      m.makeScale(Math.max(sx, 1e-3), Math.max(sy, 1e-3), 1).setPosition(o[0], o[1], o[2])
      flames.current!.setMatrixAt(i, m)
    })
    flames.current!.instanceMatrix.needsUpdate = true
  }
  useLayoutEffect(() => {
    placeFlames(1, 0)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  const sparkGeo = useMemo(() => {
    const n = 70
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3))
    g.userData.seeds = Array.from({ length: n }, (_, i) => [(i * 0.618) % 1, (i * 0.414) % 1, (i * 0.732) % 1])
    return g
  }, [])
  const sparkMat = useMemo(
    () => new THREE.PointsMaterial({ color: '#ffb347', size: 0.05, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, map: radialGlow() }),
    [],
  )
  const flashMat = useMemo(
    () =>
      new THREE.SpriteMaterial({
        map: radialGlow(),
        color: new THREE.Color('#ffb45c').multiplyScalar(3),
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        opacity: 0,
      }),
    [],
  )
  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    mat.uniforms.uTime.value = t
    const ig = THREE.MathUtils.clamp(read(ignite), 0, 1)
    // 0 → 0.3: embers arrive (handled by the chapter); 0.3 → 0.45 a smoulder; then the flames leap
    const smoulder = THREE.MathUtils.smoothstep(ig, 0.3, 0.45)
    const leap = THREE.MathUtils.smoothstep(ig, 0.42, 0.75)
    const growth = ig >= 1 ? 1 : smoulder * 0.25 + leap * 0.75 + Math.sin(Math.PI * leap) * 0.55 // overshoot, then settle
    const k = Math.max(0, read(intensity)) * Math.min(1, smoulder * 0.5 + leap)
    mat.uniforms.uIntensity.value = 3.2 * k * (1 + Math.sin(Math.PI * leap) * 0.6)
    if (flames.current) {
      flames.current.visible = k > 0.02
      if (ig < 1 || growth !== 1) placeFlames(growth, t)
    }
    const burst = Math.sin(Math.PI * leap) // 0 → 1 → 0 while the fire leaps up
    if (light.current) light.current.intensity = 14 * k * (1 + burst * 1.5) * (0.85 + Math.sin(t * 13) * 0.08 + Math.sin(t * 7.3) * 0.07)
    if (flash.current) {
      flash.current.visible = burst > 0.01
      flash.current.scale.setScalar(1 + leap * 5)
      flashMat.opacity = burst * 0.9
    }
    const pos = sparkGeo.attributes.position as THREE.BufferAttribute
    const seeds = sparkGeo.userData.seeds as number[][]
    const spread = 1 + burst * 5
    const n = seeds.length
    seeds.forEach(([a, b, c], i) => {
      const life = (t * (0.35 + a * 0.3) + b) % 1
      // only some sparks while burning steadily, all of them in the burst
      const on = i < n * (0.55 + burst * 0.45) ? 1 : 0
      pos.setXYZ(i, Math.sin(c * 40 + t) * 0.15 * life * spread, (0.2 + life * 1.6 * (1 + burst)) * on - (1 - on) * 50, Math.cos(a * 40 + t) * 0.15 * life * spread)
    })
    pos.needsUpdate = true
    sparkMat.opacity = k
    sparkMat.size = 0.05 * (1 + burst * 1.5)
    if (sparks.current) sparks.current.visible = k > 0.02
  })
  return (
    <group position={position}>
      <instancedMesh ref={flames} args={[geo, mat, offsets.length]} frustumCulled={false} renderOrder={10} />
      <points ref={sparks} geometry={sparkGeo} material={sparkMat} frustumCulled={false} />
      <sprite ref={flash} material={flashMat} position={[0, 0.5, 0]} renderOrder={12} />
      <pointLight ref={light} position={[0, 0.6, 0]} color="#ff9a3c" intensity={0} distance={14} decay={2} />
    </group>
  )
}

/** Strings of fairy lights between points; `on` 0–1 fades them in. */
export function FairyLights({ strings, on = 1, color = '#ffd27a' }: { strings: { from: Vec3; to: Vec3; sag: number }[]; on?: Live; color?: string }) {
  const ref = useRef<THREE.InstancedMesh>(null)
  const pts = useMemo(() => {
    const out: THREE.Vector3[] = []
    for (const s of strings) {
      const a = new THREE.Vector3(...s.from)
      const b = new THREE.Vector3(...s.to)
      const n = Math.max(3, Math.round(a.distanceTo(b) / 0.35))
      for (let i = 0; i <= n; i++) {
        const t = i / n
        const p = a.clone().lerp(b, t)
        p.y -= s.sag * 4 * t * (1 - t)
        out.push(p)
      }
    }
    return out
  }, [strings])
  const m = useMemo(() => new THREE.MeshBasicMaterial({ color, toneMapped: false }), [color])
  useLayoutEffect(() => {
    const mm = new THREE.Matrix4()
    pts.forEach((p, i) => {
      mm.makeTranslation(p.x, p.y, p.z)
      ref.current!.setMatrixAt(i, mm)
    })
    ref.current!.instanceMatrix.needsUpdate = true
  }, [pts])
  useFrame(({ clock }) => {
    const k = Math.max(0, Math.min(1, read(on)))
    m.color.set(color).multiplyScalar(0.15 + k * (2.6 + Math.sin(clock.elapsedTime * 2) * 0.3))
  })
  return (
    <instancedMesh ref={ref} args={[undefined, m, pts.length]} frustumCulled={false}>
      <sphereGeometry args={[0.045, 8, 6]} />
    </instancedMesh>
  )
}

/** A fabric panel that ripples gently (vertex animated). */
export function Drape({ position, rotation = [0, 0, 0], size, color }: { position: Vec3; rotation?: Vec3; size: [number, number]; color: string }) {
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(size[0], size[1], 16, 8)
    g.translate(0, -size[1] / 2, 0)
    g.userData.base = Float32Array.from(g.attributes.position.array as Float32Array)
    return g
  }, [size])
  const material = useMemo(() => new THREE.MeshStandardMaterial({ color, roughness: 0.75, side: THREE.DoubleSide }), [color])
  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    const base = geo.userData.base as Float32Array
    const p = geo.attributes.position as THREE.BufferAttribute
    for (let i = 0; i < p.count; i++) {
      const x = base[i * 3]
      const y = base[i * 3 + 1]
      const hang = -y / size[1] // 0 at the rod, 1 at the hem
      p.setZ(i, Math.sin(x * 3 + t * 1.4) * 0.06 * hang + Math.sin(x * 9) * 0.03)
    }
    p.needsUpdate = true
    geo.computeVertexNormals()
  })
  return <mesh geometry={geo} material={material} position={position} rotation={rotation} />
}

/**
 * A wedding mandap: raised platform, four decorated pillars, a fabric canopy with drapes,
 * marigold strings, fairy lights and a havan kund in the middle.
 * `lights` and `fire` (0–1) let a chapter bring them alive as night falls.
 */
export function Mandap({
  position,
  lights = 1,
  fire = 1,
  ignite = 1,
  canopy = '#b3122a',
  drape = '#f6d7a7',
}: {
  position: Vec3
  lights?: Live
  fire?: Live
  /** 0…1: the fire catching (see SacredFire) */
  ignite?: Live
  canopy?: string
  drape?: string
}) {
  const S = 3.2 // half-width
  const H = 4.2
  const pillar = useMemo(() => {
    const prof: [number, number][] = [[0, 0], [0.32, 0], [0.32, 0.25], [0.22, 0.35], [0.18, 0.45]]
    for (let i = 0; i <= 12; i++) prof.push([0.15 + 0.03 * Math.abs(Math.sin(i * 1.4)), 0.45 + ((H - 1.0) * i) / 12])
    prof.push([0.22, H - 0.45], [0.3, H - 0.3], [0.3, H], [0, H])
    return new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(r, y)), 18)
  }, [])
  const roof = useMemo(() => {
    const g = new THREE.ConeGeometry(S * 1.55, 2.2, 4, 1, true)
    g.rotateY(Math.PI / 4)
    return g
  }, [])
  const corners: Vec3[] = [[-S, 0, -S], [S, 0, -S], [S, 0, S], [-S, 0, S]]
  const strands = useMemo(
    () =>
      corners.flatMap(([x, , z]) => [
        { top: [x * 0.92, H - 0.1, z * 0.92] as Vec3, length: 2.2 },
      ]),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  )
  const swags = useMemo(
    () =>
      corners.map((c, i) => {
        const n = corners[(i + 1) % 4]
        return { from: [c[0], H - 0.05, c[2]] as Vec3, to: [n[0], H - 0.05, n[2]] as Vec3, sag: 0.55 }
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  )
  const lightStrings = useMemo(
    () => [
      ...corners.map((c) => ({ from: [c[0], H + 0.15, c[2]] as Vec3, to: [0, H + 2.1, 0] as Vec3, sag: 0.15 })),
      ...corners.map((c, i) => {
        const n = corners[(i + 1) % 4]
        return { from: [c[0], H + 0.1, c[2]] as Vec3, to: [n[0], H + 0.1, n[2]] as Vec3, sag: 0.3 }
      }),
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  )
  return (
    <group position={position}>
      {/* platform */}
      <mesh position={[0, 0.2, 0]}>
        <boxGeometry args={[S * 2 + 1.2, 0.4, S * 2 + 1.2]} />
        <meshStandardMaterial color="#f3ece2" roughness={0.35} />
      </mesh>
      <mesh position={[0, 0.41, 0]}>
        <boxGeometry args={[S * 2 + 0.2, 0.02, S * 2 + 0.2]} />
        <meshStandardMaterial color={canopy} roughness={0.8} />
      </mesh>
      {corners.map((c, i) => (
        <mesh key={i} geometry={pillar} material={materials.gold()} position={[c[0], 0.4, c[2]]} />
      ))}
      {/* canopy */}
      <mesh geometry={roof} position={[0, H + 1.1 + 0.4, 0]}>
        <meshStandardMaterial color={canopy} roughness={0.7} side={THREE.DoubleSide} />
      </mesh>
      <mesh material={materials.gold()} position={[0, H + 2.6, 0]}>
        <sphereGeometry args={[0.18, 16, 12]} />
      </mesh>
      {/* drapes tied back at the corners */}
      {corners.map((c, i) => (
        <Drape
          key={i}
          position={[c[0] * 0.98, H + 0.4, c[2] * 0.98]}
          rotation={[0, Math.atan2(c[0], c[2]) + Math.PI, 0]}
          size={[1.1, H - 0.2]}
          color={drape}
        />
      ))}
      <group position={[0, 0.4, 0]}>
        <Garland swags={swags} strands={strands} />
        <FairyLights strings={lightStrings} on={lights} />
      </group>
      {/* havan kund */}
      <mesh position={[0, 0.58, 0]}>
        <cylinderGeometry args={[0.55, 0.42, 0.36, 4, 1]} />
        <meshStandardMaterial color="#9a4a22" roughness={0.9} />
      </mesh>
      <SacredFire position={[0, 0.72, 0]} intensity={fire} ignite={ignite} />
      {/* cushions for the couple */}
      {[-1.1, 1.1].map((x) => (
        <mesh key={x} position={[x, 0.5, 1.2]}>
          <boxGeometry args={[0.8, 0.18, 0.8]} />
          <meshStandardMaterial color="#c99a3a" roughness={0.6} />
        </mesh>
      ))}
    </group>
  )
}

/**
 * A stylised glowing figure (no realistic people): flowing robe, head and turban/veil,
 * with a soft halo. `kind` picks the groom (maroon & gold) or bride (red & gold).
 */
export function GlowFigure({ kind, groupRef }: { kind: 'groom' | 'bride'; groupRef: React.RefObject<THREE.Group | null> }) {
  const body = useMemo(() => {
    const prof: [number, number][] =
      kind === 'bride'
        ? [[0, 0], [0.42, 0], [0.38, 0.2], [0.26, 0.6], [0.16, 0.95], [0.14, 1.15], [0.17, 1.32], [0.12, 1.42], [0, 1.45]]
        : [[0, 0], [0.24, 0], [0.24, 0.5], [0.22, 0.75], [0.18, 1.0], [0.2, 1.3], [0.12, 1.42], [0, 1.45]]
    return new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(r, y)), 24)
  }, [kind])
  const robe = kind === 'bride' ? '#c1121f' : '#7a1430'
  const accent = '#e9c46a'
  const glow = useMemo(
    () =>
      new THREE.SpriteMaterial({
        map: radialGlow(),
        color: new THREE.Color(kind === 'bride' ? '#ff9a8a' : '#ffd08a').multiplyScalar(0.6),
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    [kind],
  )
  return (
    <group ref={groupRef}>
      <mesh geometry={body}>
        <meshStandardMaterial color={robe} roughness={0.55} emissive={robe} emissiveIntensity={0.25} />
      </mesh>
      {/* sash / dupatta */}
      <mesh position={[0, 1.05, 0]} rotation={[0, 0, kind === 'bride' ? 0.5 : -0.5]}>
        <torusGeometry args={[0.19, 0.025, 6, 24]} />
        <meshStandardMaterial color={accent} metalness={0.6} roughness={0.35} />
      </mesh>
      <mesh position={[0, 1.6, 0]}>
        <sphereGeometry args={[0.14, 20, 14]} />
        <meshStandardMaterial color="#c68d62" roughness={0.6} />
      </mesh>
      {kind === 'groom' ? (
        <mesh position={[0, 1.72, 0]}>
          <sphereGeometry args={[0.16, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2]} />
          <meshStandardMaterial color="#e9a02a" roughness={0.5} />
        </mesh>
      ) : (
        <mesh position={[0, 1.62, -0.02]} scale={[1, 1.25, 1]}>
          <sphereGeometry args={[0.17, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.62]} />
          <meshStandardMaterial color="#d6324a" roughness={0.6} side={THREE.DoubleSide} />
        </mesh>
      )}
      <sprite material={glow} position={[0, 1.0, 0]} scale={[2.4, 2.8, 1]} />
    </group>
  )
}

/** Fireworks: bursts of glowing particles that bloom, fall and fade, on a loop. */
export function Fireworks({ centre, area = [40, 14], height = [16, 26], on = 1 }: { centre: Vec3; area?: [number, number]; height?: [number, number]; on?: Live }) {
  const BURSTS = 6
  const PER = 90
  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(BURSTS * PER * 3), 3))
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(BURSTS * PER * 3), 3))
    return g
  }, [])
  const dirs = useMemo(
    () =>
      Array.from({ length: PER }, (_, i) => {
        const y = 1 - (i / (PER - 1)) * 2
        const r = Math.sqrt(1 - y * y)
        const th = i * 2.399963
        return new THREE.Vector3(Math.cos(th) * r, y, Math.sin(th) * r)
      }),
    [],
  )
  const palette = useMemo(() => ['#ffd27a', '#ff6fa8', '#7cf2c4', '#9fb4ff', '#ff9a3c', '#ffffff'].map((c) => new THREE.Color(c)), [])
  const material = useMemo(
    () =>
      new THREE.PointsMaterial({
        size: 1.5,
        vertexColors: true,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        map: radialGlow(),
        fog: false,
        toneMapped: false,
      }),
    [],
  )
  const pts = useRef<THREE.Points>(null)
  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    const pos = geo.attributes.position as THREE.BufferAttribute
    const col = geo.attributes.color as THREE.BufferAttribute
    const k = Math.max(0, Math.min(1, read(on)))
    if (pts.current) pts.current.visible = k > 0.02
    for (let b = 0; b < BURSTS; b++) {
      const period = 2.6 + b * 0.37
      const cycle = Math.floor((t + b * 1.1) / period)
      const life = ((t + b * 1.1) % period) / period // 0 → 1
      // a different spot and colour every cycle
      const h = Math.sin(cycle * 12.9898 + b * 78.233) * 43758.5453
      const r1 = h - Math.floor(h)
      const r2 = (r1 * 7.13) % 1
      const cx = centre[0] + (r1 - 0.5) * area[0]
      const cy = centre[1] + height[0] + r2 * (height[1] - height[0])
      const cz = centre[2] - area[1] * (0.5 + r2 * 0.5)
      const c = palette[(cycle + b) % palette.length]
      const radius = 7 * (1 - Math.pow(1 - Math.min(1, life * 1.6), 3))
      const fade = life < 0.08 ? 0 : Math.max(0, 1 - (life - 0.08) / 0.85) * k
      for (let i = 0; i < PER; i++) {
        const d = dirs[i]
        const idx = b * PER + i
        pos.setXYZ(idx, cx + d.x * radius, cy + d.y * radius - life * life * 3, cz + d.z * radius)
        col.setXYZ(idx, c.r * fade * 3, c.g * fade * 3, c.b * fade * 3)
      }
    }
    pos.needsUpdate = true
    col.needsUpdate = true
  })
  return <points ref={pts} geometry={geo} material={material} frustumCulled={false} />
}
