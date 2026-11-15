import { useMemo } from 'react'
import * as THREE from 'three'
import type { Vec3 } from '../config/scene'
import { marble, radialGlow } from '../lib/textures'
import { DiyaField } from './Diya'
import { Garland } from './Garland'
import { LOTUS_H, LotusSeat } from './Singhasan'

/**
 * Decoration (shringar) for the Radha-Krishna murti, in the spirit of Ganesha's singhasan but
 * its own look: a round two-tier marble pedestal with gold bands and a pink lotus seat, diyas
 * resting on the pedestal's ledge, rose and marigold garlands round it, and behind it a
 * peacock-blue arched backdrop framed by a gold trim and an arch of flowers, with two brass
 * lamp stands and a soft glow behind the murti.
 *
 * `floor` is the stone the pedestal stands on; the murti's feet are at `murti` (x, y, z).
 * `facing` is the direction the murti faces (rotation about y; local +z = front).
 */

const BASE = { r: 0.82, h: 0.14 } // lower drum
const ARCH = { half: 1.15, spring: 1.3, back: -0.95 } // floral arch behind, relative to the pedestal

const LAMP_TOP: Vec3[] = [[0, 0.95, 0]]

const ROSES = ['#d7142b', '#e11d48', '#b0102a', '#ff5f8f']
const MARIGOLD = ['#ff8c00', '#ffa31a', '#ffb627', '#ff7a00']
const JASMINE = ['#fffaf0', '#fff4dc', '#ffffff']
const PINKS = ['#ff86bd', '#f9a8d4', '#ff5fa2', '#ffc2dc']

/** Points round a circle (in the local xz plane), from angle a0 to a1 (0 = local +z, the front). */
const arc = (r: number, y: number, a0: number, a1: number, n: number): Vec3[] =>
  Array.from({ length: n + 1 }, (_, i) => {
    const a = a0 + ((a1 - a0) * i) / n
    return [Math.sin(a) * r, y, Math.cos(a) * r]
  })

/** Scalloped swags hanging between consecutive points. */
const swagsAlong = (pts: Vec3[], sag: number) => pts.slice(0, -1).map((p, i) => ({ from: p, to: pts[i + 1], sag }))

/** The arch outline in the backdrop plane (x across, y up): up one post, over the top, down the other. */
function archPoints(half: number, spring: number, n = 40): THREE.Vector3[] {
  const pts: THREE.Vector3[] = [new THREE.Vector3(-half, 0, 0), new THREE.Vector3(-half, spring, 0)]
  for (let i = 1; i < n; i++) {
    const th = Math.PI - (i / n) * Math.PI
    pts.push(new THREE.Vector3(Math.cos(th) * half, spring + Math.sin(th) * half, 0))
  }
  pts.push(new THREE.Vector3(half, spring, 0), new THREE.Vector3(half, 0, 0))
  return pts
}

/** Brass standing lamp (samai): a turned stem on a round foot, with a dish on top. */
function samaiGeometry(h: number) {
  const p: [number, number][] = [
    [0, 0], [0.16, 0], [0.16, 0.025], [0.11, 0.05], [0.05, 0.08], [0.04, 0.14], [0.06, 0.17], [0.035, 0.2],
  ]
  for (let i = 0; i <= 10; i++) p.push([0.03 + 0.012 * Math.abs(Math.sin(i * 1.6)), 0.2 + ((h - 0.32) * i) / 10])
  p.push([0.05, h - 0.1], [0.035, h - 0.07], [0.1, h - 0.04], [0.13, h - 0.01], [0.12, h], [0, h - 0.015])
  return new THREE.LatheGeometry(p.map(([r, y]) => new THREE.Vector2(r, y)), 24)
}

/** Peacock-blue silk: soft vertical folds with a scatter of small gold flower motifs (tiles every metre). */
function silkTexture() {
  const S = 256
  const c = document.createElement('canvas')
  c.width = c.height = S
  const g = c.getContext('2d')!
  g.fillStyle = '#0f4f78'
  g.fillRect(0, 0, S, S)
  // folds
  for (let x = 0; x < S; x++) {
    const k = 0.5 + 0.5 * Math.sin((x / S) * Math.PI * 2 * 6)
    g.fillStyle = `rgba(0, 20, 40, ${0.22 * k})`
    g.fillRect(x, 0, 1, S)
  }
  // gold motifs in a staggered grid
  const motif = (x: number, y: number, r: number) => {
    g.fillStyle = 'rgba(233, 196, 106, 0.85)'
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2
      g.beginPath()
      g.ellipse(x + Math.cos(a) * r, y + Math.sin(a) * r, r * 0.75, r * 0.4, a, 0, Math.PI * 2)
      g.fill()
    }
    g.fillStyle = 'rgba(255, 236, 170, 0.95)'
    g.beginPath()
    g.arc(x, y, r * 0.45, 0, Math.PI * 2)
    g.fill()
  }
  for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) motif((i + (j % 2) * 0.5) * (S / 4) + S / 8, j * (S / 4) + S / 8, 6)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.anisotropy = 4
  return t
}

export function KrishnaShringar({ floor, murti, facing }: { floor: number; murti: Vec3; facing: number }) {
  const [mx, my, mz] = murti
  const topY = my - LOTUS_H - floor // top of the upper drum, above the floor
  const upperH = topY - BASE.h
  const upperR = 0.62

  const mats = useMemo(() => {
    return {
      marble: new THREE.MeshStandardMaterial({ map: marble(), roughness: 0.25 }),
      gold: new THREE.MeshStandardMaterial({ color: '#d8a640', metalness: 0.9, roughness: 0.35 }),
      brass: new THREE.MeshStandardMaterial({ color: '#c9973a', metalness: 0.95, roughness: 0.28 }),
      silk: new THREE.MeshStandardMaterial({ map: silkTexture(), roughness: 0.55, metalness: 0.1 }),
      lampGlow: new THREE.SpriteMaterial({
        map: radialGlow(),
        color: new THREE.Color('#ffb347').multiplyScalar(2.2),
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
      glow: new THREE.MeshBasicMaterial({
        map: radialGlow(),
        color: new THREE.Color('#ffc778').multiplyScalar(0.6),
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    }
  }, [])

  const geo = useMemo(() => {
    const outline = archPoints(ARCH.half, ARCH.spring)
    // backdrop panel: the arch's shape, filled
    const s = new THREE.Shape(outline.map((v) => new THREE.Vector2(v.x * 0.97, v.y)))
    const panel = new THREE.ShapeGeometry(s, 24)
    const trim = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(outline, false, 'catmullrom', 0.05), 120, 0.035, 8)
    return { panel, trim, samai: samaiGeometry(0.95) }
  }, [])

  const deco = useMemo(() => {
    const front = Math.PI * 0.62 // garlands and diyas cover the front, not the hidden back
    const yUpper = topY - 0.02
    const yBase = BASE.h - 0.015
    // diyas on the ledge between the drums
    const diyas = arc((upperR + BASE.r) / 2, BASE.h + 0.003, -front, front, 8)
    // the floral arch: three rows of flowers following the outline (roses outside, jasmine, marigolds inside)
    const row = (dr: number, dz: number) => {
      const pts = archPoints(ARCH.half + dr, ARCH.spring, 24).map((v) => [v.x, v.y, ARCH.back + dz] as Vec3)
      return swagsAlong(pts, 0)
    }
    // tassels hanging inside the arch
    const tassels: { top: Vec3; length: number }[] = []
    for (let i = 1; i < 10; i++) {
      const th = Math.PI - (i / 10) * Math.PI
      const r = ARCH.half - 0.1
      tassels.push({ top: [Math.cos(th) * r, ARCH.spring + Math.sin(th) * r, ARCH.back + 0.06], length: 0.18 + 0.14 * Math.sin((i / 10) * Math.PI) })
    }
    return {
      diyas,
      roses: swagsAlong(arc(upperR + 0.01, yUpper, -front, front, 10), 0.07),
      marigold: swagsAlong(arc(BASE.r + 0.01, yBase, -front, front, 12), 0.05),
      archRoses: row(0.09, 0.02),
      archJasmine: row(0, 0.05),
      archMarigold: row(-0.09, 0.02),
      tassels,
    }
  }, [topY])

  return (
    <group position={[mx, floor, mz]} rotation-y={facing}>
      {/* round pedestal: marble drums with gold bands, lotus seat on top */}
      <mesh material={mats.marble} position={[0, BASE.h / 2, 0]}>
        <cylinderGeometry args={[BASE.r, BASE.r + 0.03, BASE.h, 48]} />
      </mesh>
      <mesh material={mats.gold} position={[0, BASE.h - 0.01, 0]} rotation-x={Math.PI / 2}>
        <torusGeometry args={[BASE.r, 0.018, 8, 64]} />
      </mesh>
      <mesh material={mats.marble} position={[0, BASE.h + upperH / 2, 0]}>
        <cylinderGeometry args={[upperR, upperR + 0.04, upperH, 48]} />
      </mesh>
      {[BASE.h + 0.02, topY - 0.01].map((y) => (
        <mesh key={y} material={mats.gold} position={[0, y, 0]} rotation-x={Math.PI / 2}>
          <torusGeometry args={[upperR + (y < topY - 0.1 ? 0.035 : 0.005), 0.016, 8, 64]} />
        </mesh>
      ))}
      <LotusSeat position={[0, topY, 0]} goldMat={mats.gold} />

      {/* diyas resting on the ledge, garlands round the drums */}
      <DiyaField positions={deco.diyas} scale={1.2} />
      <Garland swags={deco.roses} palette={ROSES} spacing={0.05} size={0.75} />
      <Garland swags={deco.marigold} palette={MARIGOLD} spacing={0.06} size={0.85} />

      {/* backdrop: peacock-blue silk in a gold-trimmed arch, framed by flowers */}
      <group>
        <mesh geometry={geo.panel} material={mats.silk} position={[0, 0, ARCH.back - 0.04]} />
        <mesh geometry={geo.trim} material={mats.gold} position={[0, 0, ARCH.back]} />
        <mesh material={mats.glow} position={[0, 2.05, ARCH.back + 0.02]}>
          <planeGeometry args={[2.1, 2.1]} />
        </mesh>
        <Garland swags={deco.archRoses} palette={PINKS} spacing={0.07} />
        <Garland swags={deco.archJasmine} palette={JASMINE} spacing={0.06} size={0.8} />
        <Garland swags={deco.archMarigold} palette={MARIGOLD} spacing={0.07} />
        <Garland swags={[]} strands={deco.tassels} palette={[...ROSES, ...JASMINE]} spacing={0.055} size={0.7} />
      </group>

      {/* brass lamp stands either side */}
      {[-1, 1].map((s) => (
        <group key={s} position={[s * 1.02, 0, -0.6]}>
          <mesh geometry={geo.samai} material={mats.brass} />
          <DiyaField positions={LAMP_TOP} scale={2.2} flamesOnly />
          <sprite material={mats.lampGlow} position={[0, 1.02, 0]} scale={0.42} />
        </group>
      ))}
    </group>
  )
}
