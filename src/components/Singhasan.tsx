import { useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import type { Vec3 } from '../config/scene'
import { bellGeometry, kalashGeometry, petalGeometry } from '../lib/geometry'
import { damask, filigree, marble, radialGlow } from '../lib/textures'
import { DiyaField, row } from './Diya'
import { Garland } from './Garland'

/**
 * The decorated seat (singhasan) for the Ganesh murti: a stepped white-marble
 * altar with gold trim, a gold lotus seat, a carved gold arch (makhar) with a
 * scalloped opening over red damask, twisted gold pillars, hanging bells,
 * marigold and rose garlands, diyas resting on the steps, and plates of
 * modaks and fruit.
 *
 * Positioned so the murti sits at `seatTop` (returned via SEAT_HEIGHT).
 */

// Altar dimensions (metres), relative to the floor and the murti's x/z.
const T1 = { w: 3.0, d: 2.0, h: 0.18, dz: -0.1 } // lower step
const T2 = { w: 2.2, d: 1.6, h: 0.18, dz: -0.2 } // upper step
export const LOTUS_H = 0.14
/** Height of the lotus seat's top above the floor: the murti stands here. */
export const SEAT_HEIGHT = T1.h + T2.h + LOTUS_H

const ARCH = { half: 1.3, spring: 1.3, thick: 0.28, depth: 0.12, dz: -0.85 }

const gold = () => {
  const bump = filigree().clone()
  bump.repeat.set(2.2, 2.2)
  bump.needsUpdate = true
  return new THREE.MeshStandardMaterial({ color: '#d8a640', metalness: 1, roughness: 0.32, bumpMap: bump, bumpScale: 2.5 })
}

/** Inverted-U arch: outer round arch, inner scalloped (multifoil) opening. */
function archGeometry() {
  const { half, spring, thick } = ARCH
  const inner = half - thick
  const lobes = 7
  const s = new THREE.Shape()
  // outer: up the left side, over the top, down the right side
  s.moveTo(-half, 0)
  s.lineTo(-half, spring)
  s.absarc(0, spring, half, Math.PI, 0, true)
  s.lineTo(half, 0)
  // across the foot to the inner edge, then back up and round the scalloped opening
  s.lineTo(inner, 0)
  s.lineTo(inner, spring)
  const steps = 140
  for (let i = 0; i <= steps; i++) {
    const th = (i / steps) * Math.PI // 0 (right) → π (left)
    const scallop = 0.075 * Math.abs(Math.sin(th * lobes))
    const r = inner - scallop
    s.lineTo(Math.cos(th) * r, spring + Math.sin(th) * r)
  }
  s.lineTo(-inner, 0)
  s.closePath()
  const g = new THREE.ExtrudeGeometry(s, {
    depth: ARCH.depth,
    bevelEnabled: true,
    bevelThickness: 0.025,
    bevelSize: 0.02,
    bevelSegments: 2,
    curveSegments: 48,
  })
  g.translate(0, 0, -ARCH.depth / 2)
  return g
}

/** The opening behind the arch, filled with damask. */
function backdropGeometry() {
  const { half, spring, thick } = ARCH
  const r = half - thick + 0.06
  const s = new THREE.Shape()
  s.moveTo(-r, 0)
  s.lineTo(-r, spring)
  s.absarc(0, spring, r, Math.PI, 0, true)
  s.lineTo(r, 0)
  s.closePath()
  const g = new THREE.ShapeGeometry(s, 32)
  // UVs in metres → tile the damask
  const p = g.attributes.position
  const uv = g.attributes.uv
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) * 1.3, p.getY(i) * 1.3)
  return g
}

/** Twisted gold pillar with base, rings and a capital. */
function pillarGeometry(h: number) {
  const prof: [number, number][] = [
    [0, 0], [0.11, 0], [0.11, 0.05], [0.085, 0.07], [0.085, 0.1], [0.07, 0.12],
  ]
  const shaftTop = h - 0.16
  for (let i = 0; i <= 24; i++) {
    const y = 0.12 + ((shaftTop - 0.12) * i) / 24
    prof.push([0.055 + 0.012 * Math.abs(Math.sin(i * 1.3)), y])
  }
  prof.push([0.08, shaftTop + 0.02], [0.1, shaftTop + 0.06], [0.12, shaftTop + 0.1], [0.12, h - 0.02], [0.06, h], [0, h])
  return new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(r, y)), 20)
}

/** Lotus seat: a gold disc ringed with upturned pink-gold petals. */
export function LotusSeat({ position, goldMat }: { position: Vec3; goldMat: THREE.Material }) {
  const petal = useMemo(() => {
    const g = new THREE.SphereGeometry(0.12, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2)
    g.scale(0.55, 1.1, 0.35)
    return g
  }, [])
  const petalMat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#f0a7b8', roughness: 0.45, metalness: 0.15, emissive: '#3a0d18' }), [])
  const rings = [
    { n: 14, r: 0.5, tilt: 0.75, y: 0.02 },
    { n: 12, r: 0.42, tilt: 0.45, y: 0.05 },
  ]
  return (
    <group position={position}>
      <mesh material={goldMat} position={[0, 0.03, 0]}>
        <cylinderGeometry args={[0.52, 0.56, 0.06, 40]} />
      </mesh>
      <mesh material={goldMat} position={[0, LOTUS_H - 0.02, 0]}>
        <cylinderGeometry args={[0.46, 0.5, 0.04, 40]} />
      </mesh>
      {rings.map((rg, k) =>
        Array.from({ length: rg.n }, (_, i) => {
          const a = (i / rg.n) * Math.PI * 2 + k * 0.2
          return (
            <group key={`${k}-${i}`} position={[Math.cos(a) * rg.r, rg.y, Math.sin(a) * rg.r]} rotation-y={-a + Math.PI / 2}>
              {/* local +z points outward: tip each petal open */}
              <mesh geometry={petal} material={petalMat} rotation-x={rg.tilt} />
            </group>
          )
        }),
      )}
    </group>
  )
}

/** A stack of modaks (Ganesha's favourite sweet) on a gold plate. */
function Modaks({ position, goldMat }: { position: Vec3; goldMat: THREE.Material }) {
  const geo = useMemo(() => {
    const prof: [number, number][] = [[0, 0], [0.03, 0.002], [0.042, 0.015], [0.038, 0.035], [0.022, 0.06], [0.008, 0.08], [0, 0.088]]
    const g = new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(r, y)), 24)
    const p = g.attributes.position
    for (let i = 0; i < p.count; i++) {
      const a = Math.atan2(p.getZ(i), p.getX(i))
      const k = 1 + 0.12 * Math.max(0, Math.cos(a * 8)) // the pleats
      p.setX(i, p.getX(i) * k)
      p.setZ(i, p.getZ(i) * k)
    }
    g.computeVertexNormals()
    return g
  }, [])
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#f4e6c8', roughness: 0.7 }), [])
  const spots: Vec3[] = [
    [0, 0.02, 0], [0.075, 0.02, 0.03], [-0.07, 0.02, 0.04], [0.03, 0.02, -0.07], [-0.05, 0.02, -0.06], [0.08, 0.02, -0.05],
    [0.01, 0.075, 0.0], [-0.03, 0.075, -0.03], [0.04, 0.075, -0.02], [0.0, 0.13, -0.01],
  ]
  return (
    <group position={position}>
      <mesh material={goldMat}>
        <cylinderGeometry args={[0.17, 0.14, 0.025, 32]} />
      </mesh>
      {spots.map((p, i) => (
        <mesh key={i} geometry={geo} material={mat} position={p} rotation-y={i} />
      ))}
    </group>
  )
}

function FruitPlate({ position, goldMat }: { position: Vec3; goldMat: THREE.Material }) {
  const fruit: { p: Vec3; r: number; c: string }[] = [
    { p: [0, 0.055, 0], r: 0.045, c: '#f28c18' },
    { p: [0.08, 0.05, 0.03], r: 0.042, c: '#e8901a' },
    { p: [-0.075, 0.05, 0.035], r: 0.04, c: '#c1121f' },
    { p: [0.02, 0.05, -0.08], r: 0.04, c: '#9bbf2a' },
    { p: [-0.06, 0.05, -0.06], r: 0.043, c: '#f28c18' },
    { p: [0.02, 0.12, -0.01], r: 0.038, c: '#c1121f' },
  ]
  return (
    <group position={position}>
      <mesh material={goldMat}>
        <cylinderGeometry args={[0.17, 0.14, 0.025, 32]} />
      </mesh>
      {fruit.map((f, i) => (
        <mesh key={i} position={f.p}>
          <sphereGeometry args={[f.r, 16, 12]} />
          <meshStandardMaterial color={f.c} roughness={0.45} />
        </mesh>
      ))}
      {/* a banana or two */}
      <mesh position={[0.06, 0.03, 0.09]} rotation={[Math.PI / 2, 0, 0.6]}>
        <torusGeometry args={[0.07, 0.016, 8, 16, Math.PI * 0.7]} />
        <meshStandardMaterial color="#f2cf3a" roughness={0.5} />
      </mesh>
    </group>
  )
}

/** Rose petals scattered on the altar steps. */
function ScatteredPetals({ spots }: { spots: { p: Vec3; rot: number }[] }) {
  const ref = useRef<THREE.InstancedMesh>(null)
  const geo = useMemo(() => petalGeometry(0.035), [])
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#b3122a', roughness: 0.6, side: THREE.DoubleSide }), [])
  useLayoutEffect(() => {
    const m = new THREE.Matrix4()
    const q = new THREE.Quaternion()
    spots.forEach((s, i) => {
      q.setFromEuler(new THREE.Euler(-Math.PI / 2, 0, s.rot))
      m.compose(new THREE.Vector3(...s.p), q, new THREE.Vector3(1, 1, 1))
      ref.current!.setMatrixAt(i, m)
    })
    ref.current!.instanceMatrix.needsUpdate = true
  }, [spots])
  return <instancedMesh ref={ref} args={[geo, mat, spots.length]} />
}

export function Singhasan({ floor, murti }: { floor: number; murti: Vec3 }) {
  const [mx, , mz] = murti
  const goldMat = useMemo(gold, [])
  const plainGold = useMemo(() => new THREE.MeshStandardMaterial({ color: '#d8a640', metalness: 0.9, roughness: 0.38 }), [])
  const marbleMat = useMemo(() => new THREE.MeshStandardMaterial({ map: marble(), roughness: 0.25, metalness: 0 }), [])
  const damaskMat = useMemo(() => new THREE.MeshStandardMaterial({ map: damask(), roughness: 0.85 }), [])
  const glowMat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        map: radialGlow(),
        color: new THREE.Color('#ffb060').multiplyScalar(0.55),
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    [],
  )
  const archGeo = useMemo(archGeometry, [])
  const backGeo = useMemo(backdropGeometry, [])
  const pillarGeo = useMemo(() => pillarGeometry(ARCH.spring + 0.2), [])
  const bellGeo = useMemo(() => {
    const g = bellGeometry()
    g.scale(0.28, 0.28, 0.28)
    return g
  }, [])
  const crest = useMemo(() => kalashGeometry(0.42), [])

  const y1 = floor + T1.h // top of the lower step
  const y2 = y1 + T2.h // top of the upper step
  const archZ = mz + ARCH.dz
  const archBase = y1
  const archTop = archBase + ARCH.spring + ARCH.half

  const layout = useMemo(() => {
    // diyas in a half circle around the lotus, resting on the upper step
    const ring: Vec3[] = Array.from({ length: 9 }, (_, i) => {
      const a = THREE.MathUtils.degToRad(12 + (i / 8) * 156)
      return [mx + Math.cos(a) * 0.74, y2 + 0.005, mz + Math.sin(a) * 0.72]
    })
    // and a row along the front of the lower step
    const front = row([mx - 0.85, y1 + 0.005, mz + T1.dz + T1.d / 2 - 0.13], [mx + 0.85, y1 + 0.005, mz + T1.dz + T1.d / 2 - 0.13], 6)
    let seed = 3
    const r = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
    const petals: { p: Vec3; rot: number }[] = []
    for (let i = 0; i < 46; i++) {
      const upper = i % 2 === 0
      const w = upper ? T2.w : T1.w
      const zc = mz + (upper ? T2.dz + T2.d / 2 - 0.12 : T1.dz + T1.d / 2 - 0.06)
      const x = mx + (r() - 0.5) * w * 0.9
      const z = zc - r() * (upper ? 0.12 : 0.1)
      if (upper && Math.hypot(x - mx, z - mz) < 0.6) continue
      petals.push({ p: [x, (upper ? y2 : y1) + 0.004, z], rot: r() * Math.PI * 2 })
    }
    return { ring, front, petals }
  }, [mx, mz, y1, y2])

  const garlands = useMemo(() => {
    const pTop = archBase + ARCH.spring + 0.2
    return {
      // marigolds draped across the arch between the pillar tops, and down the pillars
      marigold: {
        swags: [
          { from: [mx - 1.48, pTop, archZ + 0.12] as Vec3, to: [mx, archTop - 0.1, archZ + 0.14] as Vec3, sag: 0.18 },
          { from: [mx, archTop - 0.1, archZ + 0.14] as Vec3, to: [mx + 1.48, pTop, archZ + 0.12] as Vec3, sag: 0.18 },
        ],
        strands: [
          { top: [mx - 1.48, pTop, archZ + 0.13] as Vec3, length: 1.1 },
          { top: [mx + 1.48, pTop, archZ + 0.13] as Vec3, length: 1.1 },
        ],
      },
      // red roses along the front of the upper step
      roses: {
        swags: [
          { from: [mx - 1.08, y2 - 0.01, mz + T2.dz + T2.d / 2 + 0.02] as Vec3, to: [mx, y2 - 0.01, mz + T2.dz + T2.d / 2 + 0.02] as Vec3, sag: 0.1 },
          { from: [mx, y2 - 0.01, mz + T2.dz + T2.d / 2 + 0.02] as Vec3, to: [mx + 1.08, y2 - 0.01, mz + T2.dz + T2.d / 2 + 0.02] as Vec3, sag: 0.1 },
        ],
      },
    }
  }, [mx, mz, archBase, archTop, archZ, y2])

  return (
    <group>
      {/* stepped marble altar with gold edging */}
      {[
        { t: T1, y: floor },
        { t: T2, y: y1 },
      ].map(({ t, y }, i) => (
        <group key={i}>
          <mesh material={marbleMat} position={[mx, y + t.h / 2, mz + t.dz]}>
            <boxGeometry args={[t.w, t.h, t.d]} />
          </mesh>
          <mesh material={plainGold} position={[mx, y + t.h - 0.015, mz + t.dz + t.d / 2 + 0.005]}>
            <boxGeometry args={[t.w + 0.01, 0.03, 0.012]} />
          </mesh>
          <mesh material={plainGold} position={[mx, y + 0.02, mz + t.dz + t.d / 2 + 0.005]}>
            <boxGeometry args={[t.w + 0.01, 0.02, 0.012]} />
          </mesh>
        </group>
      ))}

      <LotusSeat position={[mx, y2, mz]} goldMat={plainGold} />

      {/* carved gold arch over red damask, with a soft glow behind the murti */}
      <group position={[mx, archBase, archZ]}>
        <mesh geometry={backGeo} material={damaskMat} position={[0, 0, -0.07]} />
        <mesh material={glowMat} position={[0, ARCH.spring + 0.15, -0.06]}>
          <planeGeometry args={[2.4, 2.4]} />
        </mesh>
        <mesh geometry={archGeo} material={goldMat} />
        <mesh geometry={crest} material={plainGold} position={[0, ARCH.spring + ARCH.half + 0.02, 0]} />
        {[-1, 1].map((s) => (
          <group key={s} position={[s * 1.48, 0, 0.02]}>
            <mesh geometry={pillarGeo} material={goldMat} />
            <mesh material={plainGold} position={[0, ARCH.spring + 0.28, 0]}>
              <sphereGeometry args={[0.07, 16, 12]} />
            </mesh>
          </group>
        ))}
        {/* small bells hanging inside the arch */}
        {[-0.62, 0.62].map((x) => (
          <group key={x} position={[x, ARCH.spring + 0.86, 0.09]}>
            <mesh material={plainGold} position={[0, -0.09, 0]}>
              <cylinderGeometry args={[0.004, 0.004, 0.18, 6]} />
            </mesh>
            <mesh geometry={bellGeo} material={plainGold} position={[0, -0.18, 0]} />
          </group>
        ))}
      </group>

      <Garland {...garlands.marigold} />
      <Garland {...garlands.roses} palette={['#b3122a', '#c1121f', '#8f0e22']} size={0.85} spacing={0.06} />

      <DiyaField positions={layout.ring} />
      <DiyaField positions={layout.front} />
      <ScatteredPetals spots={layout.petals} />
      <Modaks position={[mx - 1.28, y1 + 0.013, mz + T1.dz + T1.d / 2 - 0.3]} goldMat={plainGold} />
      <FruitPlate position={[mx + 1.28, y1 + 0.013, mz + T1.dz + T1.d / 2 - 0.3]} goldMat={plainGold} />
    </group>
  )
}
