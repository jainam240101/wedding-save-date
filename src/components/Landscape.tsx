import { useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { assets, dawn, landscape } from '../config/scene'
import { OptionalModel, useNormalizedModel } from './Model'

// Seeded RNG so the landscape is the same on every visit.
function rng(seed: number) {
  let s = seed
  return () => ((s = (s * 16807) % 2147483647) / 2147483647)
}

type RidgeOpts = {
  radius: number
  from: number // degrees, 0 = +x (the sea)
  to: number
  peak: number
  seed: number
  low: string
  high: string
  centre?: [number, number, number]
}

/** A smooth, rugged mountain range drawn as an arc around the landscape centre. */
export function ridgeGeometry({ radius, from, to, peak, seed, low, high, centre = landscape.centre }: RidgeOpts) {
  const segs = 260
  const rows = 14
  const r = rng(seed)
  const waves = Array.from({ length: 7 }, (_, k) => ({ f: 2 + k * 3.1 + r() * 2, p: r() * 6.28, a: 1 / (k + 1) ** 0.9 }))
  const profile = (a: number) => {
    let v = 0
    let tot = 0
    for (const w of waves) {
      v += Math.sin(a * w.f + w.p) * w.a
      tot += w.a
    }
    v = v / tot // −1..1
    return Math.pow((v + 1) / 2, 1.6) // sharper peaks, broad valleys
  }
  const [cx, , cz] = centre
  const pos: number[] = []
  const col: number[] = []
  const lo = new THREE.Color(low)
  const hi = new THREE.Color(high)
  const c = new THREE.Color()
  const a0 = THREE.MathUtils.degToRad(from)
  const a1 = THREE.MathUtils.degToRad(to)
  for (let i = 0; i <= segs; i++) {
    const u = i / segs
    const a = a0 + (a1 - a0) * u
    const taper = THREE.MathUtils.smoothstep(u, 0, 0.12) * THREE.MathUtils.smoothstep(1 - u, 0, 0.12)
    const h = peak * (0.25 + 0.75 * profile(a)) * taper + 2
    for (let j = 0; j <= rows; j++) {
      const t = j / rows
      const jitter = Math.sin(a * 37 + j * 1.7) * Math.cos(a * 23 - j) * 0.08 * t * (1 - t)
      const y = -3 + h * (t + jitter)
      const rr = radius - (1 - t) * peak * 0.9
      pos.push(cx + Math.cos(a) * rr, y, cz + Math.sin(a) * rr)
      c.copy(lo).lerp(hi, Math.pow(t, 1.3) * (0.7 + 0.3 * profile(a * 3)))
      col.push(c.r, c.g, c.b)
    }
  }
  const idx: number[] = []
  for (let i = 0; i < segs; i++)
    for (let j = 0; j < rows; j++) {
      const a = i * (rows + 1) + j
      const b = a + rows + 1
      idx.push(a, a + 1, b, b, a + 1, b + 1)
    }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3))
  g.setIndex(idx)
  g.computeVertexNormals()
  return g
}

// ── Trees ────────────────────────────────────────────────────────────────────

export function canopyGeometry() {
  const r = rng(11)
  const parts = [
    [0, 0, 0, 1],
    [0.55, -0.15, 0.2, 0.75],
    [-0.5, -0.1, -0.25, 0.8],
    [0.1, 0.45, -0.1, 0.7],
    [-0.15, -0.2, 0.55, 0.7],
  ].map(([x, y, z, s]) => {
    const g = new THREE.IcosahedronGeometry(s, 1)
    const p = g.attributes.position
    for (let i = 0; i < p.count; i++) {
      const k = 1 + (r() - 0.5) * 0.22
      p.setXYZ(i, p.getX(i) * k + x, p.getY(i) * k * 0.85 + y, p.getZ(i) * k + z)
    }
    return g
  })
  const g = mergeGeometries(parts)!
  g.computeVertexNormals()
  g.translate(0, 2.4, 0)
  return g
}

export function trunkGeometry() {
  const g = new THREE.CylinderGeometry(0.12, 0.2, 1.9, 7)
  g.translate(0, 0.95, 0)
  return g
}

function palmTrunkGeometry() {
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.25, 2.4, 0),
    new THREE.Vector3(0.75, 4.8, 0),
    new THREE.Vector3(1.45, 6.9, 0),
  ])
  const g = new THREE.TubeGeometry(curve, 18, 0.13, 7, false)
  // rings on the trunk
  const p = g.attributes.position
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i)
    const k = 1 + 0.12 * Math.max(0, Math.sin(y * 9))
    const c = curve.getPoint(THREE.MathUtils.clamp(y / 6.9, 0, 1))
    p.setX(i, c.x + (p.getX(i) - c.x) * k)
    p.setZ(i, c.z + (p.getZ(i) - c.z) * k)
  }
  g.computeVertexNormals()
  return g
}

function palmFrondsGeometry() {
  const fronds: THREE.BufferGeometry[] = []
  const n = 10
  for (let k = 0; k < n; k++) {
    const g = new THREE.PlaneGeometry(0.9, 3.4, 4, 12)
    g.translate(0, 1.7, 0)
    const p = g.attributes.position
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i)
      const t = y / 3.4
      const w = Math.sin(Math.PI * Math.min(1, t * 1.15)) * (1 - t * 0.4) // taper
      const x = p.getX(i) * w
      // arch out and droop down; leaflets fold into a shallow V
      p.setXYZ(i, x, Math.sin(t * 1.9) * 1.1 - t * t * 1.6, y * 0.95 + Math.abs(x) * 0.0 - 0.0)
      p.setY(i, p.getY(i) - Math.abs(x) * 0.35)
    }
    g.rotateY((k / n) * Math.PI * 2 + (k % 2) * 0.2)
    fronds.push(g)
  }
  const g = mergeGeometries(fronds)!
  g.computeVertexNormals()
  g.translate(1.45, 6.9, 0)
  return g
}

export type Spot = { x: number; z: number; s: number; rot: number }

const blocked = (x: number, z: number) =>
  (Math.abs(x) < 3.4 && z > -27 && z < 14) || // the path the camera glides along
  (Math.abs(x) < 11 && z > -26 && z < -1) || // the verandah, ponds and flower beds
  (Math.abs(x) < 5.5 && z > -38 && z <= -27) || // the shrine
  (x > -4 && x < 27 && z > -28.5 && z < -20) || // the turn toward the sea
  (Math.abs(z) < 1.2 && Math.abs(x) < 16) || // gate walls
  (x > -8 && x < 30 && z > 38 && z < 110) // the palace courtyard and the camera's way in

function scatter(n: number, seed: number, area: { x: [number, number]; z: [number, number] }, size: [number, number]) {
  const r = rng(seed)
  const out: Spot[] = []
  let guard = 0
  while (out.length < n && guard++ < n * 30) {
    const x = area.x[0] + r() * (area.x[1] - area.x[0])
    const z = area.z[0] + r() * (area.z[1] - area.z[0])
    if (blocked(x, z)) continue
    out.push({ x, z, s: size[0] + r() * (size[1] - size[0]), rot: r() * Math.PI * 2 })
  }
  return out
}

export function Instanced({
  geometry,
  material,
  spots,
  colors,
  lean,
}: {
  geometry: THREE.BufferGeometry
  material: THREE.Material
  spots: Spot[]
  colors?: string[]
  lean?: boolean
}) {
  const ref = useRef<THREE.InstancedMesh>(null)
  useLayoutEffect(() => {
    const m = new THREE.Matrix4()
    const q = new THREE.Quaternion()
    const e = new THREE.Euler()
    const c = new THREE.Color()
    spots.forEach((s, i) => {
      e.set(lean ? Math.sin(s.rot * 3) * 0.06 : 0, s.rot, 0)
      q.setFromEuler(e)
      m.compose(new THREE.Vector3(s.x, 0, s.z), q, new THREE.Vector3(s.s, s.s, s.s))
      ref.current!.setMatrixAt(i, m)
      if (colors) ref.current!.setColorAt(i, c.set(colors[i % colors.length]))
    })
    ref.current!.instanceMatrix.needsUpdate = true
    if (ref.current!.instanceColor) ref.current!.instanceColor.needsUpdate = true
    ref.current!.computeBoundingSphere()
  }, [spots, colors, lean])
  return <instancedMesh ref={ref} args={[geometry, material, spots.length]} />
}

const M = dawn.day.mountains

export const GREENS = ['#1e3a1d', '#284a23', '#33582b', '#1a3119', '#2d4f1f', '#3b5e2a']

/** Mountains on the land side, trees inland, coconut palms along the shore. */
export function Landscape() {
  const ridges = useMemo(
    () => [
      ridgeGeometry({ radius: 330, from: 62, to: 298, peak: 85, seed: 5, low: M.far[0], high: M.far[1] }),
      ridgeGeometry({ radius: 230, from: 70, to: 290, peak: 42, seed: 9, low: M.mid[0], high: M.mid[1] }),
      ridgeGeometry({ radius: 160, from: 95, to: 265, peak: 20, seed: 17, low: M.near[0], high: M.near[1] }),
      // headlands either side of the bay, framing Dwarka (the gap between them is where the sun rises)
      ridgeGeometry({ radius: 210, from: 38, to: 84, peak: 46, seed: 23, low: M.headland[0], high: M.headland[1], centre: [64, 0, -26] }),
      ridgeGeometry({ radius: 230, from: -88, to: -16, peak: 55, seed: 29, low: M.headland[0], high: M.far[1], centre: [64, 0, -26] }),
      ridgeGeometry({ radius: 330, from: -60, to: 70, peak: 30, seed: 37, low: M.far[0], high: M.far[1], centre: [64, 0, -26] }),
    ],
    [],
  )
  const mountainMat = useMemo(() => new THREE.MeshLambertMaterial({ vertexColors: true, fog: false, side: THREE.DoubleSide }), [])

  const geo = useMemo(
    () => ({ canopy: canopyGeometry(), trunk: trunkGeometry(), palmTrunk: palmTrunkGeometry(), fronds: palmFrondsGeometry() }),
    [],
  )
  const mats = useMemo(
    () => ({
      canopy: new THREE.MeshStandardMaterial({ roughness: 0.9 }),
      bark: new THREE.MeshStandardMaterial({ color: '#4a3424', roughness: 1 }),
      palmBark: new THREE.MeshStandardMaterial({ color: '#7a6248', roughness: 1 }),
      frond: new THREE.MeshStandardMaterial({ color: '#3f6b2a', roughness: 0.75, side: THREE.DoubleSide }),
    }),
    [],
  )

  const trees = useMemo(
    () => [
      ...scatter(Math.round(landscape.trees * 0.8), 21, { x: [-110, 22], z: [-150, 95] }, [1.4, 3.2]),
      ...scatter(Math.round(landscape.trees * 0.2), 61, { x: [-14, 14], z: [-40, -2] }, [1.1, 2.0]),
    ],
    [],
  )
  const palms = useMemo(
    () => [
      ...scatter(Math.round(landscape.palms * 0.6), 31, { x: [17, 24.5], z: [-95, 55] }, [0.9, 1.3]),
      // flanking the camera as it crosses the shore
      ...scatter(8, 51, { x: [14, 25], z: [-34, -15] }, [0.95, 1.25]),
      // along the path to the shrine and peeking over the gate wall
      ...scatter(Math.round(landscape.palms * 0.3), 41, { x: [-17, 17], z: [-30, -3] }, [0.85, 1.15]),
    ],
    [],
  )

  return (
    <group>
      {/* a real mountain-range model if you've added one, otherwise the generated ridges */}
      <OptionalModel
        url={assets.models.mountains}
        fallback={ridges.map((g, i) => (
          <mesh key={i} geometry={g} material={mountainMat} />
        ))}
      >
        <MountainRanges />
      </OptionalModel>
      <Instanced geometry={geo.trunk} material={mats.bark} spots={trees} />
      <Instanced geometry={geo.canopy} material={mats.canopy} spots={trees} colors={GREENS} />
      <Instanced geometry={geo.palmTrunk} material={mats.palmBark} spots={palms} lean />
      <Instanced geometry={geo.fronds} material={mats.frond} spots={palms} lean />
    </group>
  )
}

/**
 * Copies of the mountain-range model (a square terrain tile) placed in overlapping rings
 * around the bay and inland, with their borders tapered so they slope into the water/ground.
 * Distance fog gives the far ones a natural hazy fade.
 */
function MountainRanges() {
  const base = useNormalizedModel(assets.models.mountains, 1, { by: 'longest', envMapIntensity: 0.4 })

  // Taper the tile's borders: the model is a square cut out of a larger terrain, so its
  // edges stand as cliffs. Lower the terrain smoothly toward every edge so each copy slopes
  // naturally into the water/ground and the whole range stays visible.
  const tapered = useMemo(() => {
    const t = base.clone(true)
    t.updateMatrixWorld(true)
    const box = new THREE.Box3().setFromObject(t)
    const size = box.getSize(new THREE.Vector3())
    const band = 0.22 // fraction of the tile over which the edge slopes down
    const v = new THREE.Vector3()
    t.traverse((o) => {
      const m = o as THREE.Mesh
      if (!m.isMesh) return
      // work in plain floats: the optimised model stores quantized (int16) positions/normals
      const g = m.geometry.clone()
      const src = g.attributes.position
      const pos = new Float32Array(src.count * 3)
      for (let i = 0; i < src.count; i++) pos.set([src.getX(i), src.getY(i), src.getZ(i)], i * 3)
      g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
      g.deleteAttribute('normal')
      m.geometry = g
      const inv = m.matrixWorld.clone().invert()
      const p = g.attributes.position
      for (let i = 0; i < p.count; i++) {
        v.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld)
        const u = (v.x - box.min.x) / size.x
        const w = (v.z - box.min.z) / size.z
        const d = Math.min(u, 1 - u, w, 1 - w) / band
        const k = THREE.MathUtils.smoothstep(Math.min(1, Math.max(0, d)), 0, 1)
        v.y = box.min.y + (v.y - box.min.y) * k
        v.applyMatrix4(inv)
        p.setXYZ(i, v.x, v.y, v.z)
      }
      m.geometry.computeVertexNormals()
    })
    return t
  }, [base])

  const copies = useMemo(
    () =>
      landscape.mountainModels.map((m) => {
        // wrap the clone: `base` already carries the normalising scale (longest side = 1 m)
        const o = new THREE.Group()
        const inner = tapered.clone(true)
        inner.rotation.y = THREE.MathUtils.degToRad(m.turn)
        o.add(inner)
        const a = THREE.MathUtils.degToRad(m.angle)
        const h = landscape.mountainHeight
        const sink = 1.5 // tapered edges meet y = 0; tuck them just under the water/ground
        o.position.set(m.around[0] + Math.cos(a) * m.radius, -sink, m.around[2] + Math.sin(a) * m.radius)
        o.scale.set(m.flip ? -m.width : m.width, m.width * h, m.width)
        return o
      }),
    [tapered],
  )
  return (
    <group>
      {copies.map((o, i) => (
        <primitive key={i} object={o} />
      ))}
    </group>
  )
}
