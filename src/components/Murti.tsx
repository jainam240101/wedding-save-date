import { useGLTF } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { useControls } from 'leva'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { brass } from '../config/scene'

type Props = {
  url: string
  /** Final height in metres (models are auto-scaled from their bounding box). */
  height: number
  position?: [number, number, number]
  rotationY?: number
  /** Drag to orbit a little; springs back on release. */
  interactive?: boolean
  /** Painted murti (keep its colours; only a light metallic polish). */
  paint?: boolean
}

/**
 * Loads a murti GLB and gives it a polished-brass material.
 * The Sketchfab exports ship as metalness 0 / roughness ~1 (matte), so we keep
 * their colour texture and override the PBR values (tunable in leva → Brass).
 */
export function Murti({ url, height, position = [0, 0, 0], rotationY = 0, interactive, paint }: Props) {
  const { scene } = useGLTF(url)
  const b = useControls('Brass', {
    tint: brass.tint,
    metalness: { value: brass.metalness, min: 0, max: 1, step: 0.01 },
    roughness: { value: brass.roughness, min: 0, max: 1, step: 0.01 },
    envMapIntensity: { value: brass.envMapIntensity, min: 0, max: 4, step: 0.05 },
  })

  // Clone, normalise size, sit the base on y = 0, centre on x/z.
  const { object, materials } = useMemo(() => {
    const obj = scene.clone(true)
    const mats: THREE.MeshStandardMaterial[] = []
    obj.traverse((o) => {
      const m = o as THREE.Mesh
      if (!m.isMesh) return
      const src = m.material as THREE.MeshStandardMaterial
      const mat = new THREE.MeshStandardMaterial({ map: src.map ?? null, normalMap: src.normalMap ?? null })
      m.material = mat
      mats.push(mat)
    })
    obj.updateMatrixWorld(true)
    const box = new THREE.Box3().setFromObject(obj)
    const size = box.getSize(new THREE.Vector3())
    const s = height / size.y
    const wrap = new THREE.Group()
    obj.position.set(-(box.min.x + size.x / 2), -box.min.y, -(box.min.z + size.z / 2))
    wrap.add(obj)
    wrap.scale.setScalar(s)
    return { object: wrap, materials: mats }
  }, [scene, height])

  useEffect(() => {
    for (const m of materials) {
      m.color.set(paint ? '#ffffff' : b.tint)
      m.metalness = paint ? b.metalness * 0.45 : b.metalness
      m.roughness = paint ? Math.min(1, b.roughness + 0.12) : b.roughness
      m.envMapIntensity = b.envMapIntensity
    }
  }, [materials, paint, b.tint, b.metalness, b.roughness, b.envMapIntensity])

  // Drag-to-orbit with spring-back.
  const group = useRef<THREE.Group>(null)
  const drag = useRef({ active: false, x: 0, y: 0, yaw: 0, pitch: 0 })
  useEffect(() => {
    if (!interactive) return
    const d = drag.current
    const down = (e: PointerEvent) => {
      d.active = true
      d.x = e.clientX
      d.y = e.clientY
    }
    const move = (e: PointerEvent) => {
      if (!d.active) return
      d.yaw = THREE.MathUtils.clamp(d.yaw + (e.clientX - d.x) * 0.006, -0.6, 0.6)
      d.pitch = THREE.MathUtils.clamp(d.pitch + (e.clientY - d.y) * 0.003, -0.15, 0.15)
      d.x = e.clientX
      d.y = e.clientY
    }
    const up = () => (d.active = false)
    window.addEventListener('pointerdown', down)
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
    window.addEventListener('pointercancel', up)
    return () => {
      window.removeEventListener('pointerdown', down)
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      window.removeEventListener('pointercancel', up)
    }
  }, [interactive])

  useFrame((_, dt) => {
    const g = group.current
    const d = drag.current
    if (!g) return
    if (!d.active) {
      d.yaw = THREE.MathUtils.damp(d.yaw, 0, 2.5, dt)
      d.pitch = THREE.MathUtils.damp(d.pitch, 0, 2.5, dt)
    }
    g.rotation.y = THREE.MathUtils.damp(g.rotation.y, rotationY + d.yaw, 8, dt)
    g.rotation.x = THREE.MathUtils.damp(g.rotation.x, d.pitch, 8, dt)
  })

  return (
    <group ref={group} position={position} rotation-y={rotationY}>
      <primitive object={object} />
    </group>
  )
}
