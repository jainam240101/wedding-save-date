import * as THREE from 'three'

/**
 * Procedural canvas textures: no downloads, generated once and cached.
 * Each "material" texture returns a colour map and a matching bump map so the
 * surfaces read as carved under raking diya light.
 */

const cache = new Map<string, unknown>()
function cached<T>(key: string, make: () => T): T {
  if (!cache.has(key)) cache.set(key, make())
  return cache.get(key) as T
}

function canvas(w: number, h: number) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  return [c, c.getContext('2d')!] as const
}

// Seeded RNG so textures are identical every load.
function rng(seed = 7) {
  let s = seed >>> 0
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296)
}

/** Tileable fractal value noise, values 0–1. */
function fbm(w: number, h: number, scale: number, octaves = 4, seed = 1): Float32Array {
  const out = new Float32Array(w * h)
  const r = rng(seed)
  let amp = 1
  let total = 0
  for (let o = 0; o < octaves; o++) {
    const gx = Math.max(2, Math.round(scale * 2 ** o))
    const gy = Math.max(2, Math.round((scale * 2 ** o * h) / w))
    const grid = new Float32Array(gx * gy).map(() => r())
    for (let y = 0; y < h; y++) {
      const fy = (y / h) * gy
      const y0 = Math.floor(fy) % gy
      const y1 = (y0 + 1) % gy
      const ty = fy - Math.floor(fy)
      const sy = ty * ty * (3 - 2 * ty)
      for (let x = 0; x < w; x++) {
        const fx = (x / w) * gx
        const x0 = Math.floor(fx) % gx
        const x1 = (x0 + 1) % gx
        const tx = fx - Math.floor(fx)
        const sx = tx * tx * (3 - 2 * tx)
        const a = grid[y0 * gx + x0] + (grid[y0 * gx + x1] - grid[y0 * gx + x0]) * sx
        const b = grid[y1 * gx + x0] + (grid[y1 * gx + x1] - grid[y1 * gx + x0]) * sx
        out[y * w + x] += (a + (b - a) * sy) * amp
      }
    }
    total += amp
    amp *= 0.5
  }
  for (let i = 0; i < out.length; i++) out[i] /= total
  return out
}

function toTexture(c: HTMLCanvasElement, srgb: boolean, repeat: [number, number] = [1, 1]) {
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.repeat.set(...repeat)
  t.anisotropy = 4
  t.needsUpdate = true
  return t
}

type MapPair = { map: THREE.Texture; bump: THREE.Texture }

/** Paints colour + height from a height function. */
function paint(
  w: number,
  h: number,
  height: (x: number, y: number, n: number) => number,
  colour: (hgt: number, n: number) => [number, number, number],
  noiseScale: number,
  seed: number,
): { map: HTMLCanvasElement; bump: HTMLCanvasElement } {
  const n = fbm(w, h, noiseScale, 5, seed)
  const [mc, mx] = canvas(w, h)
  const [bc, bx] = canvas(w, h)
  const mi = mx.createImageData(w, h)
  const bi = bx.createImageData(w, h)
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = y * w + x
      const hv = Math.max(0, Math.min(1, height(x, y, n[i])))
      const [r, g, b] = colour(hv, n[i])
      mi.data.set([r, g, b, 255], i * 4)
      const v = hv * 255
      bi.data.set([v, v, v, 255], i * 4)
    }
  mx.putImageData(mi, 0, 0)
  bx.putImageData(bi, 0, 0)
  return { map: mc, bump: bc }
}

/** Carved teak door: raised panels, bead borders, grain. */
export const woodTextures = () =>
  cached('wood', (): MapPair => {
    const W = 512
    const H = 1024
    const grain = fbm(W, H, 3, 3, 11)
    const panels = [
      [0.12, 0.06, 0.88, 0.3],
      [0.12, 0.36, 0.88, 0.62],
      [0.12, 0.68, 0.88, 0.94],
    ]
    const { map, bump } = paint(
      W,
      H,
      (x, y, n) => {
        const u = x / W
        const v = y / H
        let h = 0.55
        for (const [a, b, c, d] of panels) {
          const inside = u > a && u < c && v > b && v < d
          const edge = Math.min(u - a, c - u, (v - b) * 2, (d - v) * 2)
          if (inside) {
            // bevelled recess then a raised centre field with a carved lozenge
            h = edge < 0.03 ? 0.55 - edge * 10 : 0.3
            const cu = (a + c) / 2
            const cv = (b + d) / 2
            const lz = Math.abs(u - cu) / ((c - a) / 2) + Math.abs(v - cv) / ((d - b) / 2)
            if (lz < 0.72) h = 0.62 + 0.12 * Math.sin(lz * 28)
            if (lz < 0.2) h = 0.85
          }
        }
        // rope bead along the stile edges
        if (u < 0.05 || u > 0.95) h = 0.6 + 0.25 * Math.abs(Math.sin(v * 220))
        const g = Math.sin(u * 60 + grain[y * W + x] * 18) * 0.5 + 0.5
        return h + g * 0.04 + n * 0.05
      },
      (h, n) => {
        const k = 0.45 + h * 0.75 + (n - 0.5) * 0.35
        return [92 * k, 52 * k, 28 * k]
      },
      6,
      12,
    )
    return { map: toTexture(map, true), bump: toTexture(bump, false) }
  })

/** Grey-brown temple stone with block courses. */
export const stoneTextures = (tone: 'grey' | 'sand' = 'grey') =>
  cached('stone-' + tone, (): MapPair => {
    const W = 512
    const base = tone === 'sand' ? [196, 150, 98] : [118, 104, 92]
    const { map, bump } = paint(
      W,
      W,
      (x, y, n) => {
        const course = 64
        const row = Math.floor(y / course)
        const off = row % 2 ? 64 : 0
        const bx = (x + off) % 128
        const by = y % course
        const joint = bx < 3 || by < 3 ? 0.15 : 1
        return joint * (0.65 + n * 0.35)
      },
      (h, n) => {
        const k = 0.55 + h * 0.5 + (n - 0.5) * 0.25
        return [base[0] * k, base[1] * k, base[2] * k]
      },
      10,
      tone === 'sand' ? 21 : 22,
    )
    return { map: toTexture(map, true), bump: toTexture(bump, false) }
  })

/** Sandstone with carved horizontal mouldings: for shikhara slabs. */
export const carvedSandstone = () =>
  cached('carved', (): MapPair => {
    const W = 512
    const { map, bump } = paint(
      W,
      W,
      (x, y, n) => {
        const v = y / W
        const u = x / W
        // horizontal mouldings + a row of niches with chaitya arches
        const band = 0.5 + 0.35 * Math.sin(v * Math.PI * 16) ** 3
        const cell = (u * 8) % 1
        const rowv = (v * 4) % 1
        const niche = cell > 0.2 && cell < 0.8 && rowv > 0.3 && rowv < 0.85
        const arch = rowv < 0.3 + 0.18 * Math.sin(((cell - 0.2) / 0.6) * Math.PI)
        const h = niche && !arch ? 0.25 : band
        return h * 0.8 + n * 0.25
      },
      (h, n) => {
        const k = 0.6 + h * 0.5 + (n - 0.5) * 0.3
        return [214 * k, 166 * k, 108 * k]
      },
      14,
      31,
    )
    return { map: toTexture(map, true), bump: toTexture(bump, false) }
  })

/** Black wall with warm glowing arched windows: used as an emissive map. */
export const windowGlow = () =>
  cached('windows', () => {
    const [c, x] = canvas(512, 256)
    x.fillStyle = '#000'
    x.fillRect(0, 0, 512, 256)
    for (let i = 0; i < 4; i++) {
      const cx = 64 + i * 128
      const g = x.createRadialGradient(cx, 150, 4, cx, 150, 60)
      g.addColorStop(0, '#ffd28a')
      g.addColorStop(0.5, '#ff9a3c')
      g.addColorStop(1, '#3a1400')
      x.fillStyle = g
      x.beginPath()
      x.moveTo(cx - 28, 220)
      x.lineTo(cx - 28, 120)
      x.quadraticCurveTo(cx, 50, cx + 28, 120)
      x.lineTo(cx + 28, 220)
      x.closePath()
      x.fill()
    }
    return toTexture(c, true)
  })

/** Soft round glow for sprites (flames, moon halo, embers). */
export const radialGlow = () =>
  cached('glow', () => {
    const [c, x] = canvas(128, 128)
    const g = x.createRadialGradient(64, 64, 0, 64, 64, 64)
    g.addColorStop(0, 'rgba(255,255,255,1)')
    g.addColorStop(0.25, 'rgba(255,255,255,0.55)')
    g.addColorStop(1, 'rgba(255,255,255,0)')
    x.fillStyle = g
    x.fillRect(0, 0, 128, 128)
    return toTexture(c, true)
  })

/** Wispy smoke puff. */
export const smokePuff = () =>
  cached('smoke', () => {
    const S = 128
    const n = fbm(S, S, 4, 4, 41)
    const [c, x] = canvas(S, S)
    const img = x.createImageData(S, S)
    for (let y = 0; y < S; y++)
      for (let xx = 0; xx < S; xx++) {
        const d = Math.hypot(xx - S / 2, y - S / 2) / (S / 2)
        const a = Math.max(0, 1 - d) ** 1.5 * Math.max(0, n[y * S + xx] * 1.6 - 0.45)
        img.data.set([235, 228, 220, Math.min(255, a * 255)], (y * S + xx) * 4)
      }
    x.putImageData(img, 0, 0)
    return toTexture(c, true)
  })

/** Gold medallion with Devanagari text (शुभ / लाभ). */
export function medallion(text: string) {
  return cached('med-' + text, () => {
    const S = 512
    const [c, x] = canvas(S, S)
    const g = x.createRadialGradient(S * 0.4, S * 0.35, 20, S / 2, S / 2, S / 2)
    g.addColorStop(0, '#fff1c1')
    g.addColorStop(0.45, '#d9a443')
    g.addColorStop(1, '#6e4511')
    x.fillStyle = g
    x.beginPath()
    x.arc(S / 2, S / 2, S / 2 - 4, 0, Math.PI * 2)
    x.fill()
    // petal rim
    x.strokeStyle = 'rgba(80,45,8,0.75)'
    x.lineWidth = 6
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2
      x.beginPath()
      x.ellipse(S / 2 + Math.cos(a) * 205, S / 2 + Math.sin(a) * 205, 26, 12, a, 0, Math.PI * 2)
      x.stroke()
    }
    x.beginPath()
    x.arc(S / 2, S / 2, 170, 0, Math.PI * 2)
    x.stroke()
    x.fillStyle = '#5a2a06'
    x.font = `bold 190px "Tiro Devanagari Sanskrit", serif`
    x.textAlign = 'center'
    x.textBaseline = 'middle'
    x.fillText(text, S / 2, S / 2 + 18)
    return toTexture(c, true)
  })
}

/** Saffron dhwaja with gold "T ✦ J". */
export function flagTexture(text: string) {
  return cached('flag-' + text, () => {
    const [c, x] = canvas(512, 320)
    const g = x.createLinearGradient(0, 0, 0, 320)
    g.addColorStop(0, '#ff8a1e')
    g.addColorStop(0.5, '#ff6a00')
    g.addColorStop(1, '#d9480f')
    x.fillStyle = g
    x.fillRect(0, 0, 512, 320)
    x.fillStyle = '#e9c46a'
    x.fillRect(0, 18, 512, 10)
    x.fillRect(0, 292, 512, 10)
    x.fillStyle = '#fff3c4'
    x.font = '600 128px "Cormorant Garamond", serif'
    x.textAlign = 'center'
    x.textBaseline = 'middle'
    x.fillText(text, 236, 168)
    return toTexture(c, true)
  })
}

/** Peacock feather eye on transparent background. */
export const featherTexture = () =>
  cached('feather', () => {
    const [c, x] = canvas(128, 512)
    // barbs
    for (let i = 0; i < 260; i++) {
      const t = i / 260
      const y = 500 - t * 470
      const w = 50 * Math.sin(Math.min(1, t * 1.2) * Math.PI * 0.9)
      x.strokeStyle = `rgba(${40 + t * 60},${120 + t * 60},${70 + t * 20},0.55)`
      x.lineWidth = 1.2
      x.beginPath()
      x.moveTo(64, y)
      x.quadraticCurveTo(64 - w, y - 20, 64 - w * 1.1, y - 34)
      x.moveTo(64, y)
      x.quadraticCurveTo(64 + w, y - 20, 64 + w * 1.1, y - 34)
      x.stroke()
    }
    const eye = (r: number, col: string) => {
      x.fillStyle = col
      x.beginPath()
      x.ellipse(64, 90, r * 0.8, r, 0, 0, Math.PI * 2)
      x.fill()
    }
    eye(46, '#2f7d3a')
    eye(36, '#c7a23a')
    eye(28, '#1f8a8a')
    eye(18, '#163a8c')
    eye(9, '#0b0f2e')
    x.strokeStyle = '#cdb98a'
    x.lineWidth = 3
    x.beginPath()
    x.moveTo(64, 512)
    x.lineTo(64, 60)
    x.stroke()
    return toTexture(c, true)
  })

/** Carved gold filigree (scrolls and paisleys) — used as a bump map on gold. */
export const filigree = () =>
  cached('filigree', () => {
    const S = 512
    const [c, x] = canvas(S, S)
    x.fillStyle = '#404040'
    x.fillRect(0, 0, S, S)
    x.strokeStyle = '#ffffff'
    x.lineCap = 'round'
    const cell = 128
    for (let gy = 0; gy < S / cell; gy++)
      for (let gx = 0; gx < S / cell; gx++) {
        const cx = gx * cell + cell / 2
        const cy = gy * cell + cell / 2
        // a pair of mirrored scrolls + a paisley drop in each cell
        for (const dir of [-1, 1]) {
          x.lineWidth = 7
          x.beginPath()
          for (let t = 0; t < 4.6 * Math.PI; t += 0.08) {
            const r = 44 - t * 2.6
            const px = cx + dir * (Math.cos(t) * r * 0.8 + 18)
            const py = cy + Math.sin(t) * r * 0.8
            t === 0 ? x.moveTo(px, py) : x.lineTo(px, py)
          }
          x.stroke()
        }
        x.lineWidth = 5
        x.beginPath()
        x.ellipse(cx, cy - 46, 10, 16, 0, 0, Math.PI * 2)
        x.stroke()
        x.fillStyle = '#ffffff'
        for (let k = 0; k < 8; k++) {
          const a = (k / 8) * Math.PI * 2
          x.beginPath()
          x.arc(cx + Math.cos(a) * 58, cy + Math.sin(a) * 58, 4, 0, Math.PI * 2)
          x.fill()
        }
      }
    return toTexture(c, false)
  })

/** Deep red silk damask for the backdrop behind the murti. */
export const damask = () =>
  cached('damask', () => {
    const S = 512
    const [c, x] = canvas(S, S)
    x.fillStyle = '#6e0b12'
    x.fillRect(0, 0, S, S)
    x.fillStyle = 'rgba(255, 120, 90, 0.16)'
    x.strokeStyle = 'rgba(255, 200, 120, 0.22)'
    x.lineWidth = 3
    const cell = 128
    for (let gy = 0; gy <= S / cell; gy++)
      for (let gx = 0; gx <= S / cell; gx++) {
        const cx = gx * cell + (gy % 2 ? cell / 2 : 0)
        const cy = gy * cell
        // stylised lotus medallion
        for (let k = 0; k < 8; k++) {
          const a = (k / 8) * Math.PI * 2
          x.beginPath()
          x.ellipse(cx + Math.cos(a) * 22, cy + Math.sin(a) * 22, 22, 9, a, 0, Math.PI * 2)
          x.fill()
          x.stroke()
        }
        x.beginPath()
        x.arc(cx, cy, 9, 0, Math.PI * 2)
        x.stroke()
      }
    return toTexture(c, true)
  })

/** Polished white marble with faint grey veins. */
export const marble = () =>
  cached('marble', () => {
    const S = 512
    const n = fbm(S, S, 3, 5, 51)
    const [c, x] = canvas(S, S)
    const img = x.createImageData(S, S)
    for (let y = 0; y < S; y++)
      for (let xx = 0; xx < S; xx++) {
        const i = y * S + xx
        const vein = Math.pow(Math.abs(Math.sin((xx / S) * 9 + n[i] * 14)), 18)
        const v = 238 - vein * 70 - n[i] * 14
        img.data.set([v, v - 2, v - 6, 255], i * 4)
      }
    x.putImageData(img, 0, 0)
    return toTexture(c, true)
  })

/** Soft lawn grass with clover-ish variation. */
export const grass = () =>
  cached('grass', () => {
    const S = 256
    const n = fbm(S, S, 6, 4, 61)
    const m = fbm(S, S, 24, 2, 62)
    const [c, x] = canvas(S, S)
    const img = x.createImageData(S, S)
    for (let i = 0; i < S * S; i++) {
      const k = 0.75 + n[i] * 0.35 + (m[i] - 0.5) * 0.25
      img.data.set([70 * k, 118 * k, 52 * k, 255], i * 4)
    }
    x.putImageData(img, 0, 0)
    return toTexture(c, true)
  })
