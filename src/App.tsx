import { PerformanceMonitor, useGLTF } from '@react-three/drei'
import { Canvas } from '@react-three/fiber'
import { Leva } from 'leva'
import { Suspense, useEffect, useState } from 'react'
import * as THREE from 'three'
import { preloadSound } from './audio/sound'
import { CameraRig, Director } from './components/CameraRig'
import { Effects } from './components/Effects'
import { Fallback } from './components/Fallback'
import { Overlay } from './components/Overlay'
import { ScrollArea } from './components/ScrollArea'
import { Landscape } from './components/Landscape'
import { Sky } from './components/Sky'
import { assets, camera, colors, render } from './config/scene'
import { BrassEnvironment } from './dev/MurtiPreview'
import { hasWebGL, useReducedMotion } from './lib/env'
import { Dwarka } from './scenes/Dwarka'
import { GaneshTemple } from './scenes/GaneshTemple'
import { Gate } from './scenes/Gate'
import { useStore } from './state/store'

useGLTF.preload(assets.models.ganesha)

/** Mounted inside the main Suspense: when it renders, Scene 0 + 1 assets are ready. */
function Ready() {
  useEffect(() => {
    // give the GPU a couple of frames to compile shaders before the doors are tappable
    const id = window.setTimeout(() => {
      if (useStore.getState().phase === 'loading') useStore.getState().setPhase('gate')
    }, 400)
    return () => window.clearTimeout(id)
  }, [])
  return null
}

export default function App() {
  const [webgl] = useState(hasWebGL)
  const reduced = useReducedMotion()
  const lowPower = useStore((s) => s.lowPower)
  const set = useStore((s) => s.set)
  const [dpr, setDpr] = useState<number>(Math.min(render.dprMax, window.devicePixelRatio || 1))

  useEffect(() => preloadSound(), [])

  if (!webgl) return <Fallback />

  return (
    <>
      <Leva collapsed hidden={!import.meta.env.DEV} />
      <Canvas
        className="stage"
        dpr={dpr}
        gl={{ antialias: !lowPower, powerPreference: 'high-performance', toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: render.exposure }}
        camera={{ fov: camera.fovLandscape, near: 0.1, far: 1500, position: [0, camera.gate.y, 8] }}
      >
        <PerformanceMonitor
          onDecline={() => {
            setDpr((d) => Math.max(render.dprMin, d - 0.25))
            set({ lowPower: true })
          }}
          flipflops={2}
          onFallback={() => {
            setDpr(render.dprMin)
            set({ lowPower: true })
          }}
        />
        <color attach="background" args={[colors.midnight]} />
        <fog attach="fog" args={[colors.midnight, render.fog.gate.near, render.fog.gate.far]} />
        {/* fog colour/distances and the sky are driven per frame by Sky + CameraRig (see SKY_MODE) */}

        <CameraRig reduced={reduced} />
        <Director reduced={reduced} />
        <Sky />
        <Suspense fallback={null}>
          <BrassEnvironment intensity={0.8} />
          <Gate />
          <GaneshTemple />
          <Landscape />
          <Dwarka />
          <Ready />
        </Suspense>
        <Effects />
      </Canvas>
      <ScrollArea />
      <Overlay />
    </>
  )
}
