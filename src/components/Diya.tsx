import { useFrame } from '@react-three/fiber'
import { useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import type { Vec3 } from '../config/scene'
import { diyaBowlGeometry } from '../lib/geometry'

/**
 * Flame billboards, instanced. Each instance flickers on its own seed.
 * Values > 1 in the shader are what the bloom pass picks up.
 */
const flameVert = /* glsl */ `
  attribute float aSeed;
  uniform float uTime;
  uniform float uSize;
  varying vec2 vUv;
  varying float vFlick;
  void main() {
    vUv = uv;
    vec4 c = modelViewMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
    float f = 0.82 + 0.1 * sin(uTime * 9.0 + aSeed * 20.0) + 0.08 * sin(uTime * 15.3 + aSeed * 7.0);
    vFlick = f;
    float s = length(instanceMatrix[0].xyz); // 1 normally; < 1 while a lamp is catching fire
    vec2 off = position.xy * vec2(uSize * 1.4, uSize * 2.2 * f) * s;
    off.x += sin(uTime * 4.0 + aSeed * 11.0) * 0.12 * uSize * uv.y;
    c.xy += off;
    gl_Position = projectionMatrix * c;
  }
`
const flameFrag = /* glsl */ `
  uniform float uIntensity;
  uniform vec3 uCore;
  uniform vec3 uOuter;
  varying vec2 vUv;
  varying float vFlick;
  void main() {
    // flame occupies the middle of the quad, halo fills the rest
    vec2 p = vec2((vUv.x - 0.5) * 2.0, vUv.y);
    float y = clamp((p.y - 0.12) / 0.7, 0.0, 1.0);
    float r = 0.32 * sin(3.14159 * pow(y, 0.62)) * (1.0 - y * 0.35);
    float flame = smoothstep(r, r * 0.25, abs(p.x)) * step(0.12, p.y) * step(p.y, 0.83);
    float core = smoothstep(r * 0.6, 0.0, abs(p.x)) * smoothstep(0.55, 0.15, y) * step(0.12, p.y);
    float halo = exp(-length(vec2(p.x * 0.9, (p.y - 0.32) * 1.3)) * 3.6) * 0.45;
    // normal (not additive) blending, so flames stay visible over bright daylight surfaces;
    // the colour is still > 1 so the bloom pass gives them a glow
    vec3 col = mix(uOuter, uCore, clamp(core * 1.4, 0.0, 1.0));
    float a = clamp(flame + core, 0.0, 1.0) + halo * 0.35;
    gl_FragColor = vec4(col * uIntensity * vFlick, clamp(a, 0.0, 1.0));
  }
`

export function useFlameMaterial(size = 0.05, intensity = 3) {
  return useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: flameVert,
        fragmentShader: flameFrag,
        uniforms: {
          uTime: { value: 0 },
          uSize: { value: size },
          uIntensity: { value: intensity },
          uCore: { value: new THREE.Color('#fff3c4') },
          uOuter: { value: new THREE.Color('#ff8a24') },
        },
        transparent: true,
        depthWrite: false,
        blending: THREE.NormalBlending,
        toneMapped: false,
      }),
    [size, intensity],
  )
}

const flameQuad = (() => {
  const g = new THREE.PlaneGeometry(1, 1)
  g.translate(0, 0.5, 0) // base of the quad at the wick
  return g
})()
const bowlGeo = diyaBowlGeometry()
const bowlMat = new THREE.MeshStandardMaterial({ color: '#8a4522', roughness: 0.75, metalness: 0 })

type Props = {
  positions: Vec3[]
  /** Hide the clay bowls (e.g. for the prabhavali flame ring). */
  flamesOnly?: boolean
  size?: number
  intensity?: number
  /** Bob gently, for diyas floating on water. */
  bob?: boolean
  scale?: number
  /** per-diya flame 0…1 (read every frame): lets lamps light up one by one */
  lit?: (i: number) => number
}

/** Many diyas in two draw calls. */
export function DiyaField({ positions, flamesOnly, size = 0.05, intensity = 3, bob, scale = 1, lit }: Props) {
  const bowls = useRef<THREE.InstancedMesh>(null)
  const flames = useRef<THREE.InstancedMesh>(null)
  const mat = useFlameMaterial(size * scale, intensity)
  const seeds = useMemo(() => new Float32Array(positions.map((_, i) => (i * 0.6180339) % 1)), [positions])
  const m = useMemo(() => new THREE.Matrix4(), [])
  // one geometry per field, created once: a new geometry in `args` on every render would make
  // R3F rebuild the mesh and lose all its instance positions
  const flameGeo = useMemo(() => flameQuad.clone(), [])

  const place = (t: number) => {
    positions.forEach(([x, y, z], i) => {
      const dy = bob ? Math.sin(t * 1.3 + seeds[i] * 30) * 0.03 : 0
      const tilt = bob ? Math.sin(t * 0.9 + seeds[i] * 12) * 0.08 : 0
      m.makeRotationZ(tilt).scale(new THREE.Vector3(scale, scale, scale)).setPosition(x, y + dy, z)
      bowls.current?.setMatrixAt(i, m)
      m.makeTranslation(x, y + dy + 0.03 * scale, z)
      if (lit) {
        // a lamp catching fire: grows with a little overshoot
        const k = Math.max(0, Math.min(1, lit(i)))
        const f = k * (1 + 0.5 * Math.sin(Math.PI * k))
        m.makeScale(f, f, f).setPosition(x, y + dy + 0.03 * scale, z)
      }
      flames.current?.setMatrixAt(i, m)
    })
    if (bowls.current) bowls.current.instanceMatrix.needsUpdate = true
    if (flames.current) flames.current.instanceMatrix.needsUpdate = true
  }

  useLayoutEffect(() => {
    flames.current?.geometry.setAttribute('aSeed', new THREE.InstancedBufferAttribute(seeds, 1))
    place(0)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [positions])

  useFrame(({ clock }) => {
    mat.uniforms.uTime.value = clock.elapsedTime
    if (bob || lit) place(clock.elapsedTime)
  })

  return (
    <group>
      {!flamesOnly && <instancedMesh ref={bowls} args={[bowlGeo, bowlMat, positions.length]} frustumCulled={false} />}
      <instancedMesh ref={flames} args={[flameGeo, mat, positions.length]} frustumCulled={false} renderOrder={10} />
    </group>
  )
}

/** Helper: evenly spaced points on a line. */
export function row(from: Vec3, to: Vec3, n: number): Vec3[] {
  return Array.from({ length: n }, (_, i) => {
    const t = n === 1 ? 0.5 : i / (n - 1)
    return [from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t, from[2] + (to[2] - from[2]) * t]
  })
}
