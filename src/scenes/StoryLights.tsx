import { useFrame } from '@react-three/fiber'
import { useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import type { ChapterId, Vec3 } from '../config/scene'
import { radialGlow } from '../lib/textures'
import { anim } from '../state/anim'

/* ──────────────────────────────────────────────────────────────────────────
 * Light effects for the Our Story chapter: the two souls appear in a column of
 * light at their palace doors, leave a trail of rising sparks and a glowing path
 * as they walk, and light the lamps they pass.
 * ────────────────────────────────────────────────────────────────────────── */

/**
 * A column of light rising from the ground (the soul appearing at a palace door).
 * `level` 0…1 is read every frame.
 */
export function LightBeam({ position, color, level, chapter }: { position: Vec3; color: string; level: () => number; chapter: ChapterId }) {
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: { uTime: { value: 0 }, uLevel: { value: 0 }, uColor: { value: new THREE.Color(color) } },
        vertexShader: /* glsl */ `
          varying vec2 vUv;
          void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
        `,
        fragmentShader: /* glsl */ `
          uniform float uTime; uniform float uLevel; uniform vec3 uColor;
          varying vec2 vUv;
          void main() {
            // the beam grows upward as it switches on, and fades toward its top
            float grow = 1.0 - smoothstep(uLevel * 1.15 - 0.25, uLevel * 1.15, vUv.y);
            float fall = pow(1.0 - vUv.y, 1.4);
            float streaks = 0.65 + 0.35 * sin(vUv.x * 50.0 + uTime * 1.5) * sin(vUv.y * 9.0 - uTime * 3.0);
            float a = grow * fall * streaks * uLevel;
            gl_FragColor = vec4(uColor * a * 3.0, 1.0);
          }
        `,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
      }),
    [color],
  )
  const ring = useMemo(
    () =>
      new THREE.MeshBasicMaterial({ map: radialGlow(), color: new THREE.Color(color).multiplyScalar(2), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 }),
    [color],
  )
  const group = useRef<THREE.Group>(null)
  useFrame(({ clock }) => {
    if (anim.chapter !== chapter) return
    const l = level()
    mat.uniforms.uTime.value = clock.elapsedTime
    mat.uniforms.uLevel.value = l
    ring.opacity = Math.min(1, l * 1.3)
    if (group.current) group.current.visible = l > 0.003
  })
  return (
    <group ref={group} position={position}>
      <mesh material={mat} position={[0, 4.5, 0]}>
        <cylinderGeometry args={[0.55, 0.85, 9, 32, 1, true]} />
      </mesh>
      {/* pool of light on the ground */}
      <mesh material={ring} rotation-x={-Math.PI / 2} position={[0, 0.05, 0]}>
        <planeGeometry args={[4, 4]} />
      </mesh>
    </group>
  )
}

/**
 * Sparks of light that rise and fade behind a moving figure: many while it walks,
 * a few while it stands still. `strength` 0…1 (read every frame) scales everything.
 */
export function SoulTrail({
  target,
  color,
  strength,
  chapter,
}: {
  target: React.RefObject<THREE.Group | null>
  color: string
  strength: () => number
  chapter: ChapterId
}) {
  const N = 260
  const st = useMemo(() => {
    const geo = new THREE.BufferGeometry()
    const pos = new Float32Array(N * 3).fill(0)
    const col = new Float32Array(N * 3).fill(0)
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3))
    return { geo, pos, col, vel: new Float32Array(N * 3), life: new Float32Array(N), head: 0, acc: 0, last: new THREE.Vector3(), seeded: false }
  }, [])
  const mat = useMemo(
    () =>
      new THREE.PointsMaterial({
        size: 0.34,
        map: radialGlow(),
        vertexColors: true,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        sizeAttenuation: true,
      }),
    [],
  )
  const base = useMemo(() => new THREE.Color(color), [color])
  const here = useMemo(() => new THREE.Vector3(), [])

  useFrame(({ clock }, delta) => {
    if (anim.chapter !== chapter || !target.current) return
    const dt = Math.min(delta, 0.05)
    const k = strength()
    target.current.getWorldPosition(here)
    if (!st.seeded) {
      st.last.copy(here)
      st.seeded = true
    }
    const speed = here.distanceTo(st.last) / Math.max(dt, 1e-4)
    st.last.copy(here)
    // emit
    const rate = k * (speed > 0.08 ? 120 : 34)
    st.acc += rate * dt
    while (st.acc >= 1) {
      st.acc -= 1
      const i = st.head
      st.head = (st.head + 1) % N
      const a = Math.random() * Math.PI * 2
      const r = Math.random() * 0.32
      st.pos[i * 3] = here.x + Math.cos(a) * r
      st.pos[i * 3 + 1] = here.y + 0.1 + Math.random() * 1.5
      st.pos[i * 3 + 2] = here.z + Math.sin(a) * r
      st.vel[i * 3] = (Math.random() - 0.5) * 0.25
      st.vel[i * 3 + 1] = 0.35 + Math.random() * 0.7
      st.vel[i * 3 + 2] = (Math.random() - 0.5) * 0.25
      st.life[i] = 1
    }
    // move and fade
    const t = clock.elapsedTime
    for (let i = 0; i < N; i++) {
      if (st.life[i] <= 0) continue
      st.life[i] -= dt / 2.8
      const l = Math.max(0, st.life[i])
      st.pos[i * 3] += (st.vel[i * 3] + Math.sin(t * 2 + i) * 0.15) * dt
      st.pos[i * 3 + 1] += st.vel[i * 3 + 1] * dt
      st.pos[i * 3 + 2] += (st.vel[i * 3 + 2] + Math.cos(t * 1.7 + i) * 0.15) * dt
      // additive blending: fading the colour to black fades the spark
      const f = Math.pow(l, 1.4) * (0.6 + 0.4 * Math.sin(t * 9 + i * 1.3)) * 2.6
      st.col[i * 3] = base.r * f
      st.col[i * 3 + 1] = base.g * f
      st.col[i * 3 + 2] = base.b * f
    }
    st.geo.attributes.position.needsUpdate = true
    st.geo.attributes.color.needsUpdate = true
  })

  return <points geometry={st.geo} material={mat} frustumCulled={false} renderOrder={11} />
}

/**
 * A glowing ribbon on the ground along `points`, revealed up to `reveal` (0…1 of its length,
 * read every frame), with a bright spot at the leading edge: the path lights up behind the walker.
 */
export function GlowPath({
  points,
  width = 0.8,
  color,
  reveal,
  chapter,
}: {
  points: Vec3[]
  width?: number
  color: string
  reveal: () => number
  chapter: ChapterId
}) {
  const { geo, length } = useMemo(() => {
    const pts = points.map((p) => new THREE.Vector3(...p))
    // resample every 0.25 m
    const samples: { p: THREE.Vector3; d: THREE.Vector3; s: number }[] = []
    let s = 0
    for (let k = 0; k < pts.length - 1; k++) {
      const a = pts[k]
      const b = pts[k + 1]
      const seg = a.distanceTo(b)
      const d = b.clone().sub(a).normalize()
      const n = Math.max(1, Math.ceil(seg / 0.25))
      for (let i = k === 0 ? 0 : 1; i <= n; i++) samples.push({ p: a.clone().lerp(b, i / n), d, s: s + (seg * i) / n })
      s += seg
    }
    const pos: number[] = []
    const uv: number[] = []
    const idx: number[] = []
    samples.forEach(({ p, d, s: si }, i) => {
      const side = new THREE.Vector3(-d.z, 0, d.x).normalize().multiplyScalar(width / 2)
      pos.push(p.x - side.x, p.y + 0.045, p.z - side.z, p.x + side.x, p.y + 0.045, p.z + side.z)
      uv.push(si / s, 0, si / s, 1)
      if (i > 0) {
        const o = (i - 1) * 2
        idx.push(o, o + 1, o + 2, o + 1, o + 3, o + 2)
      }
    })
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
    g.setIndex(idx)
    return { geo: g, length: s }
  }, [points, width])
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: { uTime: { value: 0 }, uReveal: { value: 0 }, uLen: { value: length }, uColor: { value: new THREE.Color(color) } },
        vertexShader: /* glsl */ `
          varying vec2 vUv;
          void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
        `,
        fragmentShader: /* glsl */ `
          uniform float uTime; uniform float uReveal; uniform float uLen; uniform vec3 uColor;
          varying vec2 vUv;
          void main() {
            float across = pow(1.0 - abs(vUv.y * 2.0 - 1.0), 1.6);
            float behind = 1.0 - smoothstep(uReveal - 0.004, uReveal + 0.004, vUv.x);
            float d = (vUv.x - uReveal) * uLen; // metres from the walker
            float head = exp(-d * d / 0.35) * step(0.001, uReveal);
            float flow = 0.7 + 0.3 * sin(vUv.x * uLen * 2.5 - uTime * 3.0);
            float a = across * (behind * 1.3 * flow + head * 3.0);
            gl_FragColor = vec4(uColor * a * 2.4, 1.0);
          }
        `,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        polygonOffset: true,
        polygonOffsetFactor: -2,
      }),
    [color, length],
  )
  useFrame(({ clock }) => {
    if (anim.chapter !== chapter) return
    mat.uniforms.uTime.value = clock.elapsedTime
    mat.uniforms.uReveal.value = reveal()
  })
  return <mesh geometry={geo} material={mat} renderOrder={5} />
}

/** A soft orb of light (the soul before it takes form). `level` scales and brightens it. */
export function Orb({
  target,
  color,
  level,
  lift,
  chapter,
}: {
  target: React.RefObject<THREE.Group | null>
  color: string
  level: () => number
  /** 0 on the ground … 1 at chest height */
  lift: () => number
  chapter: ChapterId
}) {
  const ref = useRef<THREE.Sprite>(null)
  const mat = useMemo(
    () =>
      new THREE.SpriteMaterial({
        map: radialGlow(),
        color: new THREE.Color(color).multiplyScalar(2.6), // > 1: reads bright even in daylight, and blooms
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    [color],
  )
  const p = useMemo(() => new THREE.Vector3(), [])
  useLayoutEffect(() => {
    if (ref.current) ref.current.visible = false
  }, [])
  useFrame(({ clock }) => {
    if (anim.chapter !== chapter || !ref.current || !target.current) return
    const l = level()
    ref.current.visible = l > 0.01
    target.current.getWorldPosition(p)
    const pulse = 1 + 0.08 * Math.sin(clock.elapsedTime * 3)
    ref.current.position.set(p.x, p.y + 0.15 + 0.85 * lift(), p.z)
    ref.current.scale.setScalar(3.2 * l * pulse)
    mat.opacity = Math.min(1, l * 1.4)
  })
  return <sprite ref={ref} material={mat} renderOrder={12} />
}

/**
 * One ember of light per figure, flying in an arc from the figure into the fire.
 * `t` (0…1, read every frame): 0 at the figure, 1 in the fire; hidden outside (0, 1).
 */
export function Embers({
  from,
  to,
  colors,
  t,
  chapter,
}: {
  from: React.RefObject<THREE.Group | null>[]
  to: Vec3
  colors: string[]
  t: () => number
  chapter: ChapterId
}) {
  const refs = useRef<(THREE.Sprite | null)[]>([])
  const mats = useMemo(
    () =>
      colors.map(
        (c) =>
          new THREE.SpriteMaterial({
            map: radialGlow(),
            color: new THREE.Color(c).multiplyScalar(3),
            transparent: true,
            depthWrite: false,
            blending: THREE.AdditiveBlending,
          }),
      ),
    [colors],
  )
  const a = useMemo(() => new THREE.Vector3(), [])
  const b = useMemo(() => new THREE.Vector3(...to), [to])
  useFrame(({ clock }) => {
    if (anim.chapter !== chapter) return
    const k = t()
    from.forEach((f, i) => {
      const s = refs.current[i]
      if (!s || !f.current) return
      s.visible = k > 0 && k < 1
      if (!s.visible) return
      f.current.getWorldPosition(a)
      a.y += 1.05
      const e = k * k * (3 - 2 * k)
      s.position.lerpVectors(a, b, e)
      s.position.y += Math.sin(Math.PI * e) * 0.9
      s.scale.setScalar(0.55 + 0.12 * Math.sin(clock.elapsedTime * 20 + i))
    })
  })
  return (
    <group>
      {mats.map((m, i) => (
        <sprite key={i} ref={(el) => void (refs.current[i] = el)} material={m} renderOrder={12} visible={false} />
      ))}
    </group>
  )
}

/** A ring of light spreading across the ground from `position`; `t` 0…1 (hidden outside (0, 1)). */
export function LightWave({ position, color, t, chapter, radius = 14 }: { position: Vec3; color: string; t: () => number; chapter: ChapterId; radius?: number }) {
  const ref = useRef<THREE.Mesh>(null)
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: { uT: { value: 0 }, uColor: { value: new THREE.Color(color) } },
        vertexShader: /* glsl */ `
          varying vec2 vUv;
          void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
        `,
        fragmentShader: /* glsl */ `
          uniform float uT; uniform vec3 uColor; varying vec2 vUv;
          void main() {
            float r = length(vUv - 0.5) * 2.0;       // 0 centre … 1 edge
            float front = uT;                         // the ring's radius
            float ring = exp(-pow((r - front) / 0.035, 2.0));
            float inside = (1.0 - smoothstep(0.0, max(front, 0.001), r)) * 0.18;
            float a = (ring + inside) * (1.0 - uT) * 2.2;
            gl_FragColor = vec4(uColor * a, 1.0);
          }
        `,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        polygonOffset: true,
        polygonOffsetFactor: -3,
      }),
    [color],
  )
  useFrame(() => {
    if (anim.chapter !== chapter || !ref.current) return
    const k = t()
    ref.current.visible = k > 0 && k < 1
    mat.uniforms.uT.value = k
  })
  return (
    <mesh ref={ref} material={mat} position={position} rotation-x={-Math.PI / 2} renderOrder={6} visible={false}>
      <planeGeometry args={[radius * 2, radius * 2]} />
    </mesh>
  )
}
