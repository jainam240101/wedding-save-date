import { useFrame } from '@react-three/fiber'
import { useMemo } from 'react'
import * as THREE from 'three'
import { colors, dawn, world, type Vec3 } from '../config/scene'
import { anim } from '../state/anim'
import { sunDirection } from './Sky'

/**
 * Night water. Cheap enough for phones: no reflection render pass.
 * Wavy analytic normals + Blinn-Phong highlights from a few "virtual" lights
 * stretch into the long golden streaks you see under lit temples at night.
 */
const vert = /* glsl */ `
  varying vec3 vWorld;
  void main() {
    vec4 w = modelMatrix * vec4(position, 1.0);
    vWorld = w.xyz;
    gl_Position = projectionMatrix * viewMatrix * w;
  }
`
const frag = /* glsl */ `
  uniform float uTime;
  uniform vec3 uDeep;
  uniform vec3 uSkyLow;
  uniform vec3 uSkyHigh;
  uniform vec3 uLightPos[3];
  uniform vec3 uLightCol[3];
  uniform vec3 uMoonDir;
  uniform vec3 uSunDir;
  uniform float uDawn;
  uniform float uSurge;   // 0..1 how violently the water is moving as the temple rises
  uniform vec2 uCentre;   // temple centre (xz)
  uniform vec2 uHalf;     // temple footprint half-size (xz)
  uniform vec3 uFogColor;
  uniform float uFogNear;
  uniform float uFogFar;
  varying vec3 vWorld;

  float h(vec2 p, float t) {
    return 0.5 * sin(dot(p, vec2(0.21, 0.13)) * 3.0 + t * 0.9)
         + 0.35 * sin(dot(p, vec2(-0.17, 0.27)) * 4.3 + t * 1.3)
         + 0.2 * sin(dot(p, vec2(0.33, -0.12)) * 7.1 + t * 1.9)
         + 0.12 * sin(dot(p, vec2(0.05, 0.41)) * 13.0 + t * 2.7)
         + 0.07 * sin(dot(p, vec2(-0.39, -0.21)) * 23.0 + t * 3.4);
  }

  float sdBox(vec2 p, vec2 b) {
    vec2 d = abs(p) - b;
    return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0);
  }

  // base waves + rings radiating out from the rising temple
  float waveH(vec2 p, float t) {
    float d = max(sdBox(p - uCentre, uHalf), 0.0);
    float rings = sin(d * 0.9 - t * 5.0) * exp(-d * 0.045) * 3.0 * uSurge;
    return h(p, t) + rings;
  }

  void main() {
    vec2 p = vWorld.xz;
    float e = 0.05;
    float t = uTime;
    float dx = waveH(p + vec2(e, 0.0), t) - waveH(p - vec2(e, 0.0), t);
    float dz = waveH(p + vec2(0.0, e), t) - waveH(p - vec2(0.0, e), t);
    vec3 N = normalize(vec3(-dx * 0.9, 2.0 * e * 6.0, -dz * 0.9));
    vec3 V = normalize(cameraPosition - vWorld);
    float fres = 0.04 + 0.96 * pow(1.0 - max(dot(N, V), 0.0), 5.0);
    vec3 R = reflect(-V, N);
    vec3 sky = mix(uSkyLow, uSkyHigh, clamp(R.y * 1.5, 0.0, 1.0));
    vec3 col = mix(uDeep, sky, fres);

    for (int i = 0; i < 3; i++) {
      vec3 L = uLightPos[i] - vWorld;
      float d = length(L);
      L /= d;
      vec3 H = normalize(L + V);
      float s = pow(max(dot(N, H), 0.0), 220.0);
      col += uLightCol[i] * s * 60.0 / (1.0 + d * 0.06);
    }
    vec3 Hm = normalize(uMoonDir + V);
    col += vec3(0.75, 0.82, 1.0) * pow(max(dot(N, Hm), 0.0), 420.0) * 3.0 * (1.0 - uDawn);
    // the rising sun lays a golden road across the sea
    vec3 Hs = normalize(uSunDir + V);
    col += vec3(1.0, 0.72, 0.42) * pow(max(dot(N, Hs), 0.0), 160.0) * 9.0 * uDawn;

    // white water churning around the temple's base while it rises
    float edge = sdBox(p - uCentre, uHalf);
    float churn = 0.5 + 0.5 * sin(p.x * 3.1 + t * 6.0) * sin(p.y * 2.7 - t * 5.0);
    float foam = exp(-abs(edge) * 0.35) * uSurge * (0.55 + 0.45 * churn);
    col = mix(col, vec3(0.92, 0.9, 0.86) * (0.6 + 0.6 * uDawn), clamp(foam, 0.0, 0.85));

    float dist = length(cameraPosition - vWorld);
    float f = smoothstep(uFogNear, uFogFar, dist);
    gl_FragColor = vec4(mix(col, uFogColor, f), 1.0);
  }
`

/** `rises`: this light belongs to the temple, so its reflection appears only as the temple surfaces. */
const tmpDeep = new THREE.Color()

export function Water({ lights, moonDir }: { lights: { pos: Vec3; color: string; rises?: boolean }[]; moonDir: Vec3 }) {
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: vert,
        fragmentShader: frag,
        uniforms: {
          uTime: { value: 0 },
          uDeep: { value: new THREE.Color('#03041a') },
          uSkyLow: { value: new THREE.Color(colors.indigo) },
          uSkyHigh: { value: new THREE.Color(colors.midnight) },
          uLightPos: { value: lights.map((l) => new THREE.Vector3(...l.pos)) },
          uLightCol: { value: lights.map((l) => new THREE.Color(l.color)) },
          uMoonDir: { value: new THREE.Vector3(...moonDir).normalize() },
          uSunDir: { value: new THREE.Vector3(1, 0, 0) },
          uDawn: { value: 0 },
          uSurge: { value: 0 },
          uCentre: { value: new THREE.Vector2(world.dwarka.templePos[0], world.dwarka.templePos[2]) },
          uHalf: { value: new THREE.Vector2(15, 11) },
          uFogColor: { value: new THREE.Color(colors.midnight) },
          uFogNear: { value: 30 },
          uFogFar: { value: 170 },
        },
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  )
  const night = useMemo(() => ({ low: new THREE.Color(colors.indigo), high: new THREE.Color(colors.midnight) }), [])
  const day = useMemo(() => ({ low: new THREE.Color(dawn.day.horizon), high: new THREE.Color(dawn.day.skyTop) }), [])
  useFrame(({ clock, scene }) => {
    const u = mat.uniforms
    u.uTime.value = clock.elapsedTime
    u.uDawn.value = anim.dawn
    sunDirection(anim.dawn, u.uSunDir.value)
    u.uSkyLow.value.copy(night.low).lerp(day.low, anim.dawn)
    u.uSkyHigh.value.copy(night.high).lerp(day.high, anim.dawn)
    u.uDeep.value.set('#03041a').lerp(tmpDeep.set(dawn.day.water), anim.dawn)
    // surge peaks mid-rise and calms as the temple settles
    u.uSurge.value = Math.sin(Math.PI * anim.rise) ** 1.5 * (anim.rise < 1 ? 1 : 0)
    lights.forEach((l, i) => u.uLightCol.value[i].set(l.color).multiplyScalar(l.rises ? anim.rise : 1))
    const fog = scene.fog as THREE.Fog | null
    if (fog) {
      mat.uniforms.uFogColor.value.copy(fog.color)
      mat.uniforms.uFogNear.value = fog.near
      mat.uniforms.uFogFar.value = fog.far
    }
  })
  return (
    <mesh material={mat} rotation-x={-Math.PI / 2} position={[500, -0.25, -26]}>
      <planeGeometry args={[1600, 1800, 1, 1]} />
    </mesh>
  )
}
