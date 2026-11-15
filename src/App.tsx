import { Canvas } from '@react-three/fiber'
import { Stars } from '@react-three/drei'
import { Leva, useControls } from 'leva'
import { Suspense, useState } from 'react'
import { camera, colors, render } from './config/scene'
import { hasWebGL } from './lib/env'

/** The experience is a small state machine. Later steps add the real scenes. */
export type Phase = 'loading' | 'gate' | 'ganesh' | 'dwarka'

function Placeholder() {
  const t = useControls('Step 1', {
    glow: { value: 2, min: 0, max: 10, step: 0.1 },
    color: colors.gold,
  })
  return (
    <mesh position={[0, 1.4, 0]}>
      <icosahedronGeometry args={[0.6, 4]} />
      <meshStandardMaterial color={t.color} emissive={t.color} emissiveIntensity={t.glow} />
    </mesh>
  )
}

export default function App() {
  const [webgl] = useState(hasWebGL)

  return (
    <>
      <Leva collapsed hidden={!import.meta.env.DEV} />
      {webgl ? (
        <Canvas
          className="stage"
          dpr={[render.dprMin, render.dprMax]}
          gl={{ antialias: true, powerPreference: 'high-performance' }}
          camera={{ fov: camera.fov, position: camera.start.pos, near: 0.1, far: 400 }}
        >
          <color attach="background" args={[colors.midnight]} />
          <fog attach="fog" args={[colors.midnight, render.fogNear, render.fogFar]} />
          <Suspense fallback={null}>
            <Stars radius={120} depth={40} count={2500} factor={3} fade speed={0.3} />
            <Placeholder />
          </Suspense>
        </Canvas>
      ) : (
        <div className="nowebgl">WebGL unavailable — static fallback arrives in step 6.</div>
      )}
      <div className="overlay center">
        <p className="cinzel">Jainam ✦ Toshita</p>
        <p className="deva">॥ श्री गणेशाय नमः ॥</p>
        <p className="small">Step 1 scaffold — canvas is live</p>
      </div>
    </>
  )
}
