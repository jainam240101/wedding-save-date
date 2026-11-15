import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { colors, dawn, lights } from '../config/scene'
import { radialGlow } from '../lib/textures'
import { anim } from '../state/anim'

const N = dawn.night
const D = dawn.day
const c = (h: string) => new THREE.Color(h)
const tmp = new THREE.Color()

/** Current sun direction (unit vector) for a dawn value 0–1. */
export function sunDirection(k: number, out = new THREE.Vector3()) {
  const [x, , z] = dawn.sun.dir
  const elev = dawn.mode === 'morning' ? D.sunElev : THREE.MathUtils.lerp(dawn.sun.elevStart, D.sunElev, k)
  return out.set(x, elev, z).normalize()
}

function Stars({ count = 2600 }) {
  const mat = useMemo(
    () =>
      new THREE.PointsMaterial({
        size: 1.6,
        sizeAttenuation: false,
        color: '#ffffff',
        transparent: true,
        depthWrite: false,
        fog: false,
        vertexColors: true,
      }),
    [],
  )
  const geo = useMemo(() => {
    const pos = new Float32Array(count * 3)
    const col = new Float32Array(count * 3)
    let seed = 3
    const r = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
    for (let i = 0; i < count; i++) {
      const u = r() * 2 - 1
      const th = r() * Math.PI * 2
      const y = Math.abs(u) * 0.95 + 0.05 // upper hemisphere
      const rr = Math.sqrt(1 - y * y)
      pos.set([Math.cos(th) * rr * 340, y * 340, Math.sin(th) * rr * 340], i * 3)
      const b = 0.4 + r() * 0.6
      col.set([b, b, b * (0.9 + r() * 0.2)], i * 3)
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    g.setAttribute('color', new THREE.BufferAttribute(col, 3))
    return g
  }, [count])
  useFrame(({ clock }) => {
    mat.opacity = (1 - anim.dawn * 1.3) * (0.85 + Math.sin(clock.elapsedTime * 0.7) * 0.05)
  })
  return <points geometry={geo} material={mat} renderOrder={-1} />
}

/**
 * Sky dome that turns from night to sunrise as you travel to Dwarka.
 * Also owns the moon, sun, hemisphere/moon/sun lights and the fog colour,
 * so the whole atmosphere is driven from one place (anim.dawn).
 */
export function Sky() {
  const dome = useMemo(
    () =>
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        fog: false,
        uniforms: {
          uTop: { value: c(N.skyTop) },
          uHorizon: { value: c(N.horizon) },
          uSunDir: { value: new THREE.Vector3(1, 0, 0) },
          uSunCol: { value: c(D.sunGlow) },
          uWarm: { value: D.horizonWarmth },
          uDawn: { value: 0 },
        },
        vertexShader: /* glsl */ `
          varying vec3 vDir;
          void main() {
            vDir = normalize(position);
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }`,
        fragmentShader: /* glsl */ `
          uniform vec3 uTop; uniform vec3 uHorizon; uniform vec3 uSunDir; uniform vec3 uSunCol; uniform float uDawn; uniform float uWarm;
          varying vec3 vDir;
          void main() {
            vec3 d = normalize(vDir);
            float h = clamp(d.y, 0.0, 1.0);
            vec3 col = mix(uHorizon, uTop, pow(h, 0.42));
            float s = max(dot(d, uSunDir), 0.0);
            // warm glow spreading along the horizon around the sun
            float band = pow(1.0 - h, 5.0);
            col += uSunCol * (pow(s, 6.0) * 0.55 + pow(s, 48.0) * 0.8) * uDawn;
            col += vec3(1.0, 0.55, 0.35) * band * pow(s, 2.0) * 0.45 * uDawn * uWarm;
            // sun disc (HDR so bloom catches it)
            col += vec3(1.0, 0.9, 0.7) * smoothstep(0.9994, 0.9997, s) * 6.0 * uDawn;
            gl_FragColor = vec4(col, 1.0);
          }`,
      }),
    [],
  )
  const halo = useMemo(
    () =>
      new THREE.SpriteMaterial({
        map: radialGlow(),
        color: new THREE.Color('#9fb4ff').multiplyScalar(0.7),
        transparent: true,
        depthWrite: false,
        fog: false,
        blending: THREE.AdditiveBlending,
      }),
    [],
  )
  const moonMat = useMemo(
    () => new THREE.MeshBasicMaterial({ color: new THREE.Color('#f6f1dc').multiplyScalar(1.6), fog: false, toneMapped: false, transparent: true }),
    [],
  )
  const hemi = useRef<THREE.HemisphereLight>(null)
  const moon = useRef<THREE.DirectionalLight>(null)
  const sun = useRef<THREE.DirectionalLight>(null)
  const sunDir = useMemo(() => new THREE.Vector3(), [])
  const follow = useRef<THREE.Group>(null)

  useFrame(({ scene, camera }) => {
    const k = anim.dawn
    sunDirection(k, sunDir)
    // the dome travels with the camera so the sun/horizon are always "at infinity"
    follow.current?.position.copy(camera.position)
    const u = dome.uniforms
    u.uDawn.value = k
    u.uSunDir.value.copy(sunDir)
    u.uTop.value.copy(c(N.skyTop)).lerp(tmp.set(D.skyTop), k)
    u.uHorizon.value.copy(c(N.horizon)).lerp(tmp.set(D.horizon), k)

    const fog = scene.fog as THREE.Fog | null
    if (fog) fog.color.set(N.fog).lerp(tmp.set(D.fog), k)
    if (scene.background instanceof THREE.Color) scene.background.set(colors.midnight).lerp(tmp.set(D.fog), k)

    if (hemi.current) {
      hemi.current.color.set(N.hemiSky).lerp(tmp.set(D.hemiSky), k)
      hemi.current.groundColor.set(N.hemiGround).lerp(tmp.set(D.hemiGround), k)
      hemi.current.intensity = THREE.MathUtils.lerp(N.hemi, D.hemi, k)
    }
    if (moon.current) moon.current.intensity = lights.moon.intensity * (1 - k * 0.8)
    if (sun.current) {
      sun.current.intensity = D.sunIntensity * THREE.MathUtils.smoothstep(k, 0.15, 0.7)
      sun.current.position.copy(camera.position).addScaledVector(sunDir, 120)
      sun.current.target.position.copy(camera.position)
      sun.current.target.updateMatrixWorld()
    }
    moonMat.opacity = 1 - k
    halo.opacity = 1 - k
  })

  return (
    <group>
      <group ref={follow}>
        <mesh material={dome} renderOrder={-2}>
          <sphereGeometry args={[380, 48, 24]} />
        </mesh>
        <Stars />
        <group position={[-150, 110, -230]}>
          <mesh material={moonMat}>
            <sphereGeometry args={[7, 32, 16]} />
          </mesh>
          <sprite material={halo} scale={[70, 70, 1]} />
        </group>
      </group>
      <hemisphereLight ref={hemi} args={[N.hemiSky, N.hemiGround, N.hemi]} />
      <directionalLight ref={moon} position={lights.moon.pos} color={lights.moon.color} intensity={lights.moon.intensity} />
      <directionalLight ref={sun} color={dawn.sun.color} intensity={0} />
    </group>
  )
}
