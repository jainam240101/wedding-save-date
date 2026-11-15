import { useFrame } from '@react-three/fiber'
import { useMemo } from 'react'
import * as THREE from 'three'
import { colors, type Vec3 } from '../config/scene'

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

  void main() {
    vec2 p = vWorld.xz;
    float e = 0.05;
    float t = uTime;
    float dx = h(p + vec2(e, 0.0), t) - h(p - vec2(e, 0.0), t);
    float dz = h(p + vec2(0.0, e), t) - h(p - vec2(0.0, e), t);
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
    col += vec3(0.75, 0.82, 1.0) * pow(max(dot(N, Hm), 0.0), 420.0) * 3.0;

    float dist = length(cameraPosition - vWorld);
    float f = smoothstep(uFogNear, uFogFar, dist);
    gl_FragColor = vec4(mix(col, uFogColor, f), 1.0);
  }
`

export function Water({ lights, moonDir }: { lights: { pos: Vec3; color: string }[]; moonDir: Vec3 }) {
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
          uFogColor: { value: new THREE.Color(colors.midnight) },
          uFogNear: { value: 30 },
          uFogFar: { value: 170 },
        },
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  )
  useFrame(({ clock, scene }) => {
    mat.uniforms.uTime.value = clock.elapsedTime
    const fog = scene.fog as THREE.Fog | null
    if (fog) {
      mat.uniforms.uFogColor.value.copy(fog.color)
      mat.uniforms.uFogNear.value = fog.near
      mat.uniforms.uFogFar.value = fog.far
    }
  })
  return (
    <mesh material={mat} rotation-x={-Math.PI / 2} position={[150, -0.25, -26]}>
      <planeGeometry args={[400, 400, 1, 1]} />
    </mesh>
  )
}
