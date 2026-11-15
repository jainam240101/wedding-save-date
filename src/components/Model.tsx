import { useGLTF } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { Component, Suspense, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import * as THREE from 'three'
import type { Vec3 } from '../config/scene'

/**
 * Optional models: if a GLB is missing or broken, render `fallback` (or nothing)
 * instead of crashing the scene. Drop the file in public/models/ and it appears.
 */
class Boundary extends Component<{ children: ReactNode; fallback?: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  componentDidCatch(e: unknown) {
    if (import.meta.env.DEV) console.info('[model] optional model not loaded — using fallback:', (e as Error)?.message)
  }
  render() {
    return this.state.failed ? (this.props.fallback ?? null) : <Suspense fallback={null}>{this.props.children}</Suspense>
  }
}

const exists = new Map<string, Promise<boolean>>()
/** HEAD-check a file so a missing optional model never even starts loading. */
function checkExists(url: string) {
  if (!exists.has(url))
    exists.set(
      url,
      fetch(url, { method: 'HEAD' })
        .then((r) => r.ok && !(r.headers.get('content-type') ?? '').includes('text/html'))
        .catch(() => false),
    )
  return exists.get(url)!
}

export function OptionalModel({ url, children, fallback }: { url: string; children: ReactNode; fallback?: ReactNode }) {
  const [ok, setOk] = useState<boolean | null>(null)
  useEffect(() => {
    let live = true
    checkExists(url).then((v) => live && setOk(v))
    return () => {
      live = false
    }
  }, [url])
  if (ok === null) return null
  if (!ok) return <>{fallback ?? null}</>
  return <Boundary fallback={fallback}>{children}</Boundary>
}

/**
 * Clone a GLB scene, keep its own materials, and normalise it:
 * longest side (or height) = `size`, base on y = 0, centred on x/z.
 * `alignLongestToY` stands thin things (feathers) upright regardless of how they were exported.
 */
export function useNormalizedModel(url: string, size: number, opts: { by?: 'height' | 'longest'; alignLongestToY?: boolean; envMapIntensity?: number } = {}) {
  const { scene } = useGLTF(url)
  return useMemo(() => {
    const obj = scene.clone(true)
    obj.traverse((o) => {
      const m = o as THREE.Mesh
      if (!m.isMesh) return
      m.castShadow = false
      const mats = Array.isArray(m.material) ? m.material : [m.material]
      m.material = mats.map((mat) => {
        const c = (mat as THREE.MeshStandardMaterial).clone()
        if ('envMapIntensity' in c && opts.envMapIntensity !== undefined) c.envMapIntensity = opts.envMapIntensity
        return c
      }) as unknown as THREE.Material
      if (mats.length === 1) m.material = (m.material as unknown as THREE.Material[])[0]
    })
    const inner = new THREE.Group()
    inner.add(obj)
    if (opts.alignLongestToY) {
      inner.updateMatrixWorld(true)
      const s = new THREE.Box3().setFromObject(inner).getSize(new THREE.Vector3())
      if (s.x >= s.y && s.x >= s.z) inner.rotation.z = Math.PI / 2
      else if (s.z >= s.y && s.z >= s.x) inner.rotation.x = Math.PI / 2
    }
    inner.updateMatrixWorld(true)
    const box = new THREE.Box3().setFromObject(inner)
    const dim = box.getSize(new THREE.Vector3())
    const ref = opts.by === 'longest' ? Math.max(dim.x, dim.y, dim.z) : dim.y
    const wrap = new THREE.Group()
    const centre = new THREE.Group()
    centre.position.set(-(box.min.x + dim.x / 2), -box.min.y, -(box.min.z + dim.z / 2))
    centre.add(inner)
    wrap.add(centre)
    wrap.scale.setScalar(size / ref)
    return wrap
  }, [scene, size, opts.by, opts.alignLongestToY, opts.envMapIntensity])
}

/** A static prop from a GLB with its original materials. */
export function Prop({ url, height, position, rotationY = 0 }: { url: string; height: number; position: Vec3; rotationY?: number }) {
  const object = useNormalizedModel(url, height, { envMapIntensity: 1.2 })
  return <primitive object={object} position={position} rotation-y={rotationY} />
}

/**
 * A prop with a gentle idle: a slow look-around turn and a soft bob, each on its own
 * rhythm (seeded), so a group of birds never moves in sync.
 */
export function LivelyProp({ url, height, position, rotationY = 0, seed = 0 }: { url: string; height: number; position: Vec3; rotationY?: number; seed?: number }) {
  const object = useNormalizedModel(url, height, { envMapIntensity: 1.2 })
  const ref = useRef<THREE.Group>(null)
  useFrame(({ clock }) => {
    const g = ref.current
    if (!g) return
    const t = clock.elapsedTime + seed * 7.3
    // look-around: mostly still, occasionally turning a little one way then back
    const look = Math.sin(t * 0.35) * 0.18 + Math.sin(t * 0.13 + seed) * 0.12
    g.rotation.order = 'YXZ' // pitch about the bird's own axis, whichever way it faces
    g.rotation.y = rotationY + look
    g.position.y = position[1] + Math.max(0, Math.sin(t * 1.1 + seed)) * 0.012
    g.rotation.x = Math.max(0, Math.sin(t * 0.5 + seed * 2)) ** 6 * 0.1 // the odd dip forward
  })
  return (
    <group ref={ref} position={position} rotation-y={rotationY}>
      <primitive object={object} />
    </group>
  )
}
