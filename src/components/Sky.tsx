import { Stars } from '@react-three/drei'
import { useMemo } from 'react'
import * as THREE from 'three'
import { colors } from '../config/scene'
import { radialGlow } from '../lib/textures'

/** Gradient night dome, stars and a soft moon with halo. */
export function Sky() {
  const dome = useMemo(
    () =>
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        fog: false,
        uniforms: {
          uTop: { value: new THREE.Color(colors.midnight) },
          uHorizon: { value: new THREE.Color('#1d1b4f') },
          uGlow: { value: new THREE.Color('#3a2448') },
        },
        vertexShader: /* glsl */ `
          varying vec3 vDir;
          void main() {
            vDir = normalize(position);
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }`,
        fragmentShader: /* glsl */ `
          uniform vec3 uTop; uniform vec3 uHorizon; uniform vec3 uGlow;
          varying vec3 vDir;
          void main() {
            float h = clamp(vDir.y, 0.0, 1.0);
            vec3 c = mix(uHorizon, uTop, pow(h, 0.45));
            c += uGlow * pow(1.0 - h, 6.0) * 0.6;
            gl_FragColor = vec4(c, 1.0);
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
  return (
    <group>
      <mesh material={dome} renderOrder={-1}>
        <sphereGeometry args={[380, 32, 16]} />
      </mesh>
      <Stars radius={300} depth={60} count={3000} factor={6} saturation={0} fade speed={0.4} />
      <group position={[170, 95, -230]}>
        <mesh>
          <sphereGeometry args={[7, 32, 16]} />
          <meshBasicMaterial color={new THREE.Color('#f6f1dc').multiplyScalar(1.6)} fog={false} toneMapped={false} />
        </mesh>
        <sprite material={halo} scale={[70, 70, 1]} />
      </group>
    </group>
  )
}
