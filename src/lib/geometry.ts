import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

const V2 = (x: number, y: number) => new THREE.Vector2(x, y)

/** Temple bell (ghanta): lathe of a real bell profile, crown at y = 0, lip at y ≈ −0.5. */
export function bellGeometry() {
  const outer: [number, number][] = [
    [0.0, 0.0], [0.05, 0.0], [0.072, -0.018], [0.098, -0.06], [0.116, -0.13], [0.126, -0.22],
    [0.138, -0.31], [0.158, -0.385], [0.192, -0.44], [0.226, -0.472], [0.243, -0.49], [0.245, -0.5],
  ]
  const inner: [number, number][] = [
    [0.232, -0.503], [0.212, -0.49], [0.178, -0.455], [0.142, -0.39], [0.118, -0.3],
    [0.104, -0.18], [0.088, -0.08], [0.0, -0.055],
  ]
  return new THREE.LatheGeometry([...outer, ...inner].map(([r, y]) => V2(r, y)), 72)
}

/** Clay diya bowl, ~0.13 m across. */
export function diyaBowlGeometry() {
  const p: [number, number][] = [
    [0, 0], [0.035, 0], [0.052, 0.008], [0.062, 0.022], [0.066, 0.034], [0.06, 0.036],
    [0.05, 0.024], [0.03, 0.018], [0, 0.017],
  ]
  return new THREE.LatheGeometry(p.map(([r, y]) => V2(r, y)), 18)
}

/** Marigold head: a crumpled sphere. */
export function marigoldGeometry(radius = 0.045, detail = 2) {
  const g = new THREE.IcosahedronGeometry(radius, detail)
  const pos = g.attributes.position
  const v = new THREE.Vector3()
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i)
    const k = 1 + 0.16 * Math.sin(v.x * 140) * Math.sin(v.y * 150) * Math.sin(v.z * 130)
    v.multiplyScalar(k)
    pos.setXYZ(i, v.x, v.y, v.z)
  }
  g.computeVertexNormals()
  return g
}

export function leafGeometry(len = 0.24, width = 0.07) {
  const s = new THREE.Shape()
  s.moveTo(0, 0)
  s.quadraticCurveTo(width, -len * 0.35, 0, -len)
  s.quadraticCurveTo(-width, -len * 0.35, 0, 0)
  const g = new THREE.ShapeGeometry(s, 8)
  // slight fold along the midrib
  const pos = g.attributes.position
  for (let i = 0; i < pos.count; i++) pos.setZ(i, Math.abs(pos.getX(i)) * 0.5)
  g.computeVertexNormals()
  return g
}

export function petalGeometry(size = 0.05) {
  const s = new THREE.Shape()
  s.moveTo(0, 0)
  s.bezierCurveTo(size * 0.6, size * 0.2, size * 0.5, size, 0, size * 1.1)
  s.bezierCurveTo(-size * 0.5, size, -size * 0.6, size * 0.2, 0, 0)
  const g = new THREE.ShapeGeometry(s, 6)
  const pos = g.attributes.position
  for (let i = 0; i < pos.count; i++) pos.setZ(i, (pos.getX(i) / size) ** 2 * size * 0.4)
  g.computeVertexNormals()
  return g
}

/** Points along a hanging garland between a and b. */
export function catenary(a: THREE.Vector3, b: THREE.Vector3, sag: number, n: number) {
  const pts: THREE.Vector3[] = []
  for (let i = 0; i <= n; i++) {
    const t = i / n
    const p = a.clone().lerp(b, t)
    p.y -= sag * 4 * t * (1 - t)
    pts.push(p)
  }
  return pts
}

// ── Nagara temple pieces ─────────────────────────────────────────────────────

/** Pancharatha plan: a square with stepped projections on every face (unit half-width). */
function rathaShape(scale: number) {
  const segs: [number, number, number][] = [
    [-1, -0.68, 1.0],
    [-0.68, -0.34, 1.09],
    [-0.34, 0.34, 1.2],
    [0.34, 0.68, 1.09],
    [0.68, 1, 1.0],
  ]
  const pts: THREE.Vector2[] = []
  for (let k = 0; k < 4; k++) {
    const th = (k * Math.PI) / 2
    const n = V2(Math.cos(th), Math.sin(th))
    const t = V2(-Math.sin(th), Math.cos(th))
    for (const [a, b, d] of segs) {
      pts.push(n.clone().multiplyScalar(d).add(t.clone().multiplyScalar(a)).multiplyScalar(scale))
      pts.push(n.clone().multiplyScalar(d).add(t.clone().multiplyScalar(b)).multiplyScalar(scale))
    }
  }
  return new THREE.Shape(pts)
}

function slab(scale: number, height: number, y: number, bevel = 0.04) {
  const g = new THREE.ExtrudeGeometry(rathaShape(scale), {
    depth: height,
    bevelEnabled: true,
    bevelThickness: bevel * height,
    bevelSize: bevel * scale * 0.5,
    bevelSegments: 1,
    curveSegments: 1,
  })
  g.rotateX(-Math.PI / 2)
  g.translate(0, y, 0)
  return g
}

/** Ribbed amalaka disc. */
export function amalakaGeometry(radius: number) {
  const prof: [number, number][] = []
  for (let i = 0; i <= 16; i++) {
    const a = -Math.PI / 2 + (i / 16) * Math.PI
    prof.push([Math.max(0.0001, Math.cos(a) * radius), Math.sin(a) * radius * 0.42])
  }
  const g = new THREE.LatheGeometry(prof.map(([r, y]) => V2(r, y)), 64)
  const pos = g.attributes.position
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i)
    const z = pos.getZ(i)
    const ang = Math.atan2(z, x)
    const k = 1 + 0.07 * Math.abs(Math.cos(ang * 16))
    pos.setX(i, x * k)
    pos.setZ(i, z * k)
  }
  g.computeVertexNormals()
  return g
}

/** Kalash finial: stacked pots and a point. */
export function kalashGeometry(h: number) {
  const p: [number, number][] = [
    [0, 0], [0.22, 0], [0.3, 0.06], [0.36, 0.18], [0.34, 0.3], [0.2, 0.38], [0.14, 0.42], [0.2, 0.46],
    [0.24, 0.52], [0.22, 0.6], [0.12, 0.66], [0.1, 0.7], [0.15, 0.74], [0.13, 0.8], [0.06, 0.86],
    [0.03, 0.96], [0, 1],
  ]
  return new THREE.LatheGeometry(p.map(([r, y]) => V2(r * h * 0.5, y * h)), 32)
}

/** Curvilinear shikhara: banded ratha slabs following the nagara curve. */
export function shikharaGeometry(height: number, halfWidth: number, layers = 24) {
  const parts: THREE.BufferGeometry[] = []
  const lh = height / layers
  for (let i = 0; i < layers; i++) {
    const t = i / layers
    const s = halfWidth * (1 - 0.6 * Math.pow(t, 1.7))
    parts.push(slab(s, lh * 0.74, i * lh))
    parts.push(slab(s * 0.93, lh * 0.26, i * lh + lh * 0.74, 0))
  }
  return mergeGeometries(parts)!
}

/**
 * Full nagara tower: main shikhara + urushringas (half-towers clinging to each face)
 * + amalaka. Returns stone geometry and the y where the kalash should sit.
 */
export function nagaraTower(height: number, halfWidth: number, detail = 1) {
  const parts: THREE.BufferGeometry[] = [shikharaGeometry(height, halfWidth, Math.round(24 * detail))]
  const sub = (h: number, w: number, x: number, y: number, z: number) => {
    const g = shikharaGeometry(h, w, Math.max(8, Math.round(12 * detail)))
    g.translate(x, y, z)
    parts.push(g)
    const am = amalakaGeometry(w * 0.55).toNonIndexed()
    am.translate(x, y + h + w * 0.12, z)
    parts.push(am)
  }
  for (let k = 0; k < 4; k++) {
    const th = (k * Math.PI) / 2
    const nx = Math.cos(th)
    const nz = Math.sin(th)
    // big urushringa on the central projection
    const d1 = halfWidth * 1.08
    sub(height * 0.5, halfWidth * 0.42, nx * d1, 0, nz * d1)
    // a smaller pair lower down, on the side projections
    if (detail >= 1) {
      const tx = -nz
      const tz = nx
      const d2 = halfWidth * 1.0
      for (const s of [-1, 1]) {
        sub(height * 0.3, halfWidth * 0.26, nx * d2 + tx * s * halfWidth * 0.62, 0, nz * d2 + tz * s * halfWidth * 0.62)
      }
    }
  }
  const topW = halfWidth * 0.4
  const am = amalakaGeometry(topW * 1.15).toNonIndexed()
  am.translate(0, height + topW * 0.3, 0)
  parts.push(am)
  // neck (griva) below amalaka
  const neck = new THREE.CylinderGeometry(topW * 0.75, topW * 0.85, topW * 0.4, 24).toNonIndexed()
  neck.translate(0, height + topW * 0.0, 0)
  parts.push(neck)
  for (const p of parts) if (!p.attributes.uv) p.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(p.attributes.position.count * 2), 2))
  return { geometry: mergeGeometries(parts.map((p) => p.index ? p.toNonIndexed() : p))!, top: height + topW * 0.62 }
}

/** Stepped pyramidal roof (samvarana) over a mandapa. */
export function samvaranaGeometry(halfWidth: number, height: number, tiers = 7) {
  const parts: THREE.BufferGeometry[] = []
  const th = height / tiers
  for (let i = 0; i < tiers; i++) {
    const s = halfWidth * (1 - (i / tiers) * 0.78)
    parts.push(slab(s, th * 0.7, i * th, 0.1))
    parts.push(slab(s * 0.88, th * 0.3, i * th + th * 0.7, 0))
  }
  const bell = new THREE.LatheGeometry(
    ([[0, 0], [halfWidth * 0.3, 0], [halfWidth * 0.26, halfWidth * 0.15], [halfWidth * 0.12, halfWidth * 0.3], [0, halfWidth * 0.34]] as [number, number][]).map(([r, y]) => V2(r, y)),
    24,
  ).toNonIndexed()
  bell.translate(0, height, 0)
  parts.push(bell)
  return mergeGeometries(parts)!
}
