import { Environment, Lightformer, OrbitControls } from '@react-three/drei'
import { Canvas } from '@react-three/fiber'
import { Suspense } from 'react'
import { assets } from '../config/scene'
import { Murti } from '../components/Murti'
import { Prop } from '../components/Model'

/** Dev route #/murti — both optimised murtis under neutral + warm light. */
export default function MurtiPreview() {
  return (
    <Canvas className="stage" camera={{ position: [0, 1.3, 4.4], fov: 40 }} dpr={[1, 1.5]}>
      <color attach="background" args={['#14122a']} />
      <BrassEnvironment />
      <pointLight position={[1.2, 1.4, 1.5]} color="#ffb060" intensity={6} />
      <directionalLight position={[-2, 3, -2]} color="#9fb4ff" intensity={1} />
      <Suspense fallback={null}>
        <Murti url={assets.models.ganesha} height={1.3} position={[-0.75, 0, 0]} interactive />
        <Murti url={assets.models.radhaKrishna} height={1.3} position={[0.75, 0, 0]} />
        <Prop url={assets.models.peacock} height={0.9} position={[-0.75, 0, 1.2]} />
        <Prop url={assets.models.peacockFeather} height={0.9} position={[0.75, 0, 1.2]} />
      </Suspense>
      <OrbitControls target={[0, 0.65, 0]} />
    </Canvas>
  )
}

/** Offline "HDRI": warm softboxes + cool rim, rendered once into an env map. */
export function BrassEnvironment({ intensity = 1 }: { intensity?: number }) {
  return (
    <Environment resolution={256} frames={1} environmentIntensity={intensity}>
      <color attach="background" args={['#0b0a1c']} />
      <Lightformer form="rect" intensity={3} color="#ffb766" position={[0, 2, 4]} scale={[6, 2, 1]} />
      <Lightformer form="rect" intensity={2} color="#ff8a3c" position={[-4, 0.5, 1]} rotation-y={Math.PI / 2} scale={[4, 1.2, 1]} />
      <Lightformer form="rect" intensity={1.5} color="#ffd9a0" position={[4, 1, 1]} rotation-y={-Math.PI / 2} scale={[4, 1.2, 1]} />
      <Lightformer form="ring" intensity={1.2} color="#8fa6ff" position={[0, 5, -4]} scale={3} />
      <Lightformer form="rect" intensity={0.6} color="#3a2a60" position={[0, -3, 0]} rotation-x={Math.PI / 2} scale={[10, 10, 1]} />
    </Environment>
  )
}
