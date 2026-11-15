import { useFrame } from '@react-three/fiber'
import { useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import type { Vec3 } from '../config/scene'
import { materials } from '../components/Architecture'
import { DiyaField, row } from '../components/Diya'
import { Garland } from '../components/Garland'
import { marigoldGeometry } from '../lib/geometry'

/**
 * What you see when the temple doors open: a verandah courtyard between the gate and
 * the Ganesh shrine — lotus ponds either side of the path, pillared colonnades with
 * hanging lamps, flower beds, and a rangoli just inside the doors.
 * The camera glides straight down the middle (x ≈ 0).
 */

const POND = { x: 4.2, z: -12.5, w: 3.2, d: 15 } // one each side, mirrored in x
const COLONNADE = { x: 8.6, z0: -3, z1: -24, h: 3.4 }

/** Still, glassy pond water with a soft ripple, reflecting the sky. */
function PondWater({ position, size }: { position: Vec3; size: [number, number] }) {
  const mat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#1f6f86',
        roughness: 0.08,
        metalness: 0.2,
        envMapIntensity: 1.6,
        transparent: true,
        opacity: 0.92,
      }),
    [],
  )
  const geo = useMemo(() => new THREE.PlaneGeometry(size[0], size[1], 24, 48), [size])
  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    const p = geo.attributes.position as THREE.BufferAttribute
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i)
      const y = p.getY(i)
      p.setZ(i, Math.sin(x * 3 + t * 1.2) * 0.012 + Math.sin(y * 2.2 - t * 0.9) * 0.012)
    }
    p.needsUpdate = true
    geo.computeVertexNormals()
  })
  return <mesh geometry={geo} material={mat} position={position} rotation-x={-Math.PI / 2} />
}

/** Lily pads and pink lotuses scattered on a pond, bobbing gently. */
function Lotuses({ centre, size, seed }: { centre: Vec3; size: [number, number]; seed: number }) {
  const pads = useRef<THREE.InstancedMesh>(null)
  const flowers = useRef<THREE.InstancedMesh>(null)
  const spots = useMemo(() => {
    let s = seed
    const r = () => ((s = (s * 16807) % 2147483647) / 2147483647)
    return Array.from({ length: 16 }, () => ({
      x: centre[0] + (r() - 0.5) * size[0] * 0.85,
      z: centre[2] + (r() - 0.5) * size[1] * 0.9,
      s: 0.7 + r() * 0.6,
      rot: r() * 6.28,
      flower: r() > 0.45,
    }))
  }, [centre, size, seed])
  const padGeo = useMemo(() => {
    const g = new THREE.CircleGeometry(0.42, 20, 0.25, Math.PI * 2 - 0.5) // the little notch
    g.rotateX(-Math.PI / 2)
    return g
  }, [])
  const lotusGeo = useMemo(() => {
    // two rings of upturned petals
    const parts: THREE.BufferGeometry[] = []
    for (const [n, r, tilt, h] of [
      [8, 0.12, 0.9, 0.0],
      [6, 0.06, 0.45, 0.04],
    ] as const) {
      for (let i = 0; i < n; i++) {
        const g = new THREE.SphereGeometry(0.11, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2)
        g.scale(0.45, 1.2, 0.22)
        g.rotateX(tilt)
        g.translate(0, h, r)
        g.rotateY((i / n) * Math.PI * 2 + (h ? 0.3 : 0))
        parts.push(g.toNonIndexed())
      }
    }
    const merged = new THREE.BufferGeometry()
    const pos: number[] = []
    const nor: number[] = []
    for (const p of parts) {
      pos.push(...(p.attributes.position.array as Float32Array))
      nor.push(...(p.attributes.normal.array as Float32Array))
    }
    merged.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
    merged.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3))
    return merged
  }, [])
  const flowerSpots = spots.filter((s) => s.flower)
  const m = useMemo(() => new THREE.Matrix4(), [])
  const q = useMemo(() => new THREE.Quaternion(), [])
  const sc = useMemo(() => new THREE.Vector3(), [])
  const place = (t: number) => {
    spots.forEach((s, i) => {
      q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), s.rot + Math.sin(t * 0.3 + i) * 0.05)
      m.compose(new THREE.Vector3(s.x, centre[1] + 0.03 + Math.sin(t * 0.8 + i) * 0.006, s.z), q, sc.set(s.s, 1, s.s))
      pads.current?.setMatrixAt(i, m)
    })
    flowerSpots.forEach((s, i) => {
      q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), s.rot)
      m.compose(new THREE.Vector3(s.x + 0.12, centre[1] + 0.06 + Math.sin(t * 0.8 + i) * 0.006, s.z), q, sc.set(1.4, 1.4, 1.4))
      flowers.current?.setMatrixAt(i, m)
    })
    if (pads.current) pads.current.instanceMatrix.needsUpdate = true
    if (flowers.current) flowers.current.instanceMatrix.needsUpdate = true
  }
  useLayoutEffect(() => place(0))
  useFrame(({ clock }) => place(clock.elapsedTime))
  return (
    <group>
      <instancedMesh ref={pads} args={[padGeo, undefined, spots.length]} frustumCulled={false}>
        <meshStandardMaterial color="#3f7f2a" roughness={0.95} side={THREE.DoubleSide} />
      </instancedMesh>
      <instancedMesh ref={flowers} args={[lotusGeo, undefined, flowerSpots.length]} frustumCulled={false}>
        <meshStandardMaterial color="#f4a3c0" roughness={0.45} emissive="#4a1024" emissiveIntensity={0.3} side={THREE.DoubleSide} />
      </instancedMesh>
    </group>
  )
}

/** A low bush covered in marigolds (or roses). */
export function FlowerBed({
  from,
  to,
  palette,
  seed,
  blooms: perBush = 9,
  bloomSize = 0.06,
  gap = 0.9,
}: {
  from: Vec3
  to: Vec3
  palette: string[]
  seed: number
  /** flowers per bush */
  blooms?: number
  bloomSize?: number
  /** metres between bushes */
  gap?: number
}) {
  const bushes = useRef<THREE.InstancedMesh>(null)
  const blooms = useRef<THREE.InstancedMesh>(null)
  const flowerGeo = useMemo(() => marigoldGeometry(bloomSize, perBush > 12 ? 1 : 2), [bloomSize, perBush])
  const data = useMemo(() => {
    let s = seed
    const r = () => ((s = (s * 16807) % 2147483647) / 2147483647)
    const a = new THREE.Vector3(...from)
    const b = new THREE.Vector3(...to)
    const n = Math.max(2, Math.round(a.distanceTo(b) / gap))
    const bushPts = Array.from({ length: n }, (_, i) => a.clone().lerp(b, i / (n - 1)).add(new THREE.Vector3((r() - 0.5) * 0.3, 0, (r() - 0.5) * 0.3)))
    const bloomPts: { p: THREE.Vector3; c: string }[] = []
    bushPts.forEach((p) => {
      for (let k = 0; k < perBush; k++) {
        const th = r() * Math.PI * 2
        const ph = r() * 1.2
        bloomPts.push({
          p: p.clone().add(new THREE.Vector3(Math.cos(th) * Math.sin(ph) * 0.42, 0.38 + Math.cos(ph) * 0.3, Math.sin(th) * Math.sin(ph) * 0.42)),
          c: palette[Math.floor(r() * palette.length)],
        })
      }
    })
    return { bushPts, bloomPts }
  }, [from, to, palette, seed, perBush, gap])
  useLayoutEffect(() => {
    const m = new THREE.Matrix4()
    const c = new THREE.Color()
    data.bushPts.forEach((p, i) => {
      m.makeScale(1, 0.75, 1).setPosition(p.x, p.y + 0.32, p.z)
      bushes.current!.setMatrixAt(i, m)
    })
    data.bloomPts.forEach((b, i) => {
      m.makeTranslation(b.p.x, b.p.y, b.p.z)
      blooms.current!.setMatrixAt(i, m)
      blooms.current!.setColorAt(i, c.set(b.c))
    })
    bushes.current!.instanceMatrix.needsUpdate = true
    blooms.current!.instanceMatrix.needsUpdate = true
    if (blooms.current!.instanceColor) blooms.current!.instanceColor.needsUpdate = true
  }, [data])
  return (
    <group>
      <instancedMesh ref={bushes} args={[undefined, undefined, data.bushPts.length]}>
        <icosahedronGeometry args={[0.45, 1]} />
        <meshStandardMaterial color="#2f5a24" roughness={0.9} flatShading />
      </instancedMesh>
      <instancedMesh ref={blooms} args={[flowerGeo, undefined, data.bloomPts.length]}>
        <meshStandardMaterial roughness={0.8} />
      </instancedMesh>
    </group>
  )
}

/** Painted rangoli disc just inside the doors. */
function Rangoli({ position, radius }: { position: Vec3; radius: number }) {
  const tex = useMemo(() => {
    const S = 512
    const c = document.createElement('canvas')
    c.width = c.height = S
    const x = c.getContext('2d')!
    const cx = S / 2
    const ring = (r: number, n: number, col: string, petal: number) => {
      x.fillStyle = col
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2
        x.beginPath()
        x.ellipse(cx + Math.cos(a) * r, cx + Math.sin(a) * r, petal, petal * 0.45, a, 0, Math.PI * 2)
        x.fill()
      }
    }
    x.clearRect(0, 0, S, S)
    x.fillStyle = '#ffffff'
    x.beginPath()
    x.arc(cx, cx, 250, 0, Math.PI * 2)
    x.fill()
    x.fillStyle = '#c1121f'
    x.beginPath()
    x.arc(cx, cx, 238, 0, Math.PI * 2)
    x.fill()
    ring(200, 16, '#ff9500', 46)
    ring(150, 12, '#ffd000', 40)
    ring(100, 10, '#ff5fa2', 34)
    ring(56, 8, '#2f8f3a', 26)
    x.fillStyle = '#ffffff'
    x.beginPath()
    x.arc(cx, cx, 26, 0, Math.PI * 2)
    x.fill()
    const t = new THREE.CanvasTexture(c)
    t.colorSpace = THREE.SRGBColorSpace
    return t
  }, [])
  return (
    <mesh position={position} rotation-x={-Math.PI / 2}>
      <circleGeometry args={[radius, 48]} />
      <meshStandardMaterial map={tex} transparent roughness={0.9} />
    </mesh>
  )
}

/** A colonnade of slim arched pillars with a roof and hanging lamps (faces the path). */
function Colonnade({ side }: { side: -1 | 1 }) {
  const n = 7
  const zs = Array.from({ length: n }, (_, i) => COLONNADE.z0 + ((COLONNADE.z1 - COLONNADE.z0) * i) / (n - 1))
  const x = side * COLONNADE.x
  const len = Math.abs(COLONNADE.z1 - COLONNADE.z0)
  const zMid = (COLONNADE.z0 + COLONNADE.z1) / 2
  const swags = useMemo(
    () =>
      zs.slice(0, -1).map((z, i) => ({ from: [x - side * 0.3, COLONNADE.h - 0.2, z] as Vec3, to: [x - side * 0.3, COLONNADE.h - 0.2, zs[i + 1]] as Vec3, sag: 0.5 })),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  )
  const lamps = useMemo(() => zs.slice(0, -1).map((z, i) => [x - side * 0.3, COLONNADE.h - 0.95, (z + zs[i + 1]) / 2] as Vec3), [])
  return (
    <group>
      <mesh material={materials.sandstone('#e3c79a')} position={[x + side * 0.6, 0.12, zMid]}>
        <boxGeometry args={[2.6, 0.24, len + 1]} />
      </mesh>
      {zs.map((z) => (
        <group key={z} position={[x - side * 0.3, 0.24, z]}>
          <mesh material={materials.cream()} position={[0, COLONNADE.h / 2 - 0.12, 0]}>
            <cylinderGeometry args={[0.13, 0.16, COLONNADE.h - 0.24, 12]} />
          </mesh>
          <mesh material={materials.cream()} position={[0, 0.1, 0]}>
            <boxGeometry args={[0.42, 0.2, 0.42]} />
          </mesh>
          <mesh material={materials.cream()} position={[0, COLONNADE.h - 0.3, 0]}>
            <boxGeometry args={[0.46, 0.22, 0.46]} />
          </mesh>
        </group>
      ))}
      {/* roof and back wall */}
      <mesh material={materials.sandstone('#d7a77a')} position={[x + side * 0.6, COLONNADE.h + 0.08, zMid]}>
        <boxGeometry args={[3, 0.3, len + 1.2]} />
      </mesh>
      <mesh material={materials.windows('#d7a77a')} position={[x + side * 1.8, COLONNADE.h / 2 + 0.1, zMid]}>
        <boxGeometry args={[0.3, COLONNADE.h, len + 1]} />
      </mesh>
      <Garland swags={swags} />
      {/* hanging brass lamps */}
      {lamps.map((p, i) => (
        <group key={i} position={p}>
          <mesh position={[0, 0.45, 0]}>
            <cylinderGeometry args={[0.006, 0.006, 0.9, 4]} />
            <meshStandardMaterial color="#c99a3a" />
          </mesh>
          <mesh>
            <sphereGeometry args={[0.13, 14, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2]} />
            <meshStandardMaterial color="#d9a444" metalness={0.85} roughness={0.3} side={THREE.DoubleSide} />
          </mesh>
        </group>
      ))}
      <DiyaField positions={lamps.map((p) => [p[0], p[1] - 0.03, p[2]] as Vec3)} flamesOnly size={0.06} />
    </group>
  )
}

export function Verandah() {
  const pondBorder = useMemo(() => materials.sandstone('#e8d3ad'), [])
  return (
    <group>
      {[-1, 1].map((s) => {
        const cx = s * POND.x
        return (
          <group key={s}>
            {/* stone kerb, then the water slightly below it */}
            <mesh material={pondBorder} position={[cx, 0.1, POND.z]}>
              <boxGeometry args={[POND.w + 0.5, 0.2, POND.d + 0.5]} />
            </mesh>
            {/* the kerb is a solid slab 0.2 high: the water sits just above it, inset from the edge */}
            <PondWater position={[cx, 0.215, POND.z]} size={[POND.w, POND.d]} />
            <Lotuses centre={[cx, 0.215, POND.z]} size={[POND.w, POND.d]} seed={s > 0 ? 11 : 23} />
            <DiyaField
              positions={row([cx - s * (POND.w / 2 + 0.05), 0.22, POND.z + POND.d / 2], [cx - s * (POND.w / 2 + 0.05), 0.22, POND.z - POND.d / 2], 8)}
            />
            <FlowerBed
              from={[s * 1.95, 0, -2.5]}
              to={[s * 1.95, 0, -22.5]}
              palette={s > 0 ? ['#ff8c00', '#ffb627', '#ff9500'] : ['#ffb627', '#ff8c00', '#f97316']}
              seed={s > 0 ? 5 : 9}
            />
            <FlowerBed
              from={[s * 6.6, 0, -3]}
              to={[s * 6.6, 0, -22]}
              palette={['#c1121f', '#ff5fa2', '#ffd1e0', '#b3122a']}
              seed={s > 0 ? 7 : 13}
            />
            <Colonnade side={s as -1 | 1} />
          </group>
        )
      })}
      <Rangoli position={[0, 0.03, -2.6]} radius={1.05} />
    </group>
  )
}
