import { Bloom, EffectComposer, Noise, ToneMapping, Vignette } from '@react-three/postprocessing'
import { useControls } from 'leva'
import { ToneMappingMode } from 'postprocessing'
import { dawn, render } from '../config/scene'
import { useStore } from '../state/store'

/** Restrained bloom on flames/gold, vignette, a whisper of grain. Dropped entirely in low-power mode. */
export function Effects() {
  const lowPower = useStore((s) => s.lowPower)
  const t = useControls('Post', {
    bloom: { value: render.bloom.intensity, min: 0, max: 3 },
    threshold: { value: dawn.day.bloomThreshold, min: 0, max: 2 },
    vignette: { value: render.vignette, min: 0, max: 1 },
  })
  if (lowPower) return null
  return (
    <EffectComposer multisampling={0}>
      <Bloom mipmapBlur intensity={t.bloom} luminanceThreshold={t.threshold} luminanceSmoothing={render.bloom.smoothing} />
      <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
      <Vignette offset={0.25} darkness={t.vignette} />
      <Noise premultiply opacity={0.35} />
    </EffectComposer>
  )
}
