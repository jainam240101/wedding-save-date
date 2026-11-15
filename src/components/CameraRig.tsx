import { useFrame, useThree } from '@react-three/fiber'
import gsap from 'gsap'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { camera as cam, chapters, dawn, render, rise, timings, worlds, type CamKey } from '../config/scene'
import { anim } from '../state/anim'
import { useStore } from '../state/store'

// Keep the scripted intro on real time even if a slow phone drops frames.
gsap.ticker.lagSmoothing(0)

const curves = (keys: CamKey[]) => ({
  pos: new THREE.CatmullRomCurve3(keys.map((k) => new THREE.Vector3(...k.pos)), false, 'centripetal'),
  target: new THREE.CatmullRomCurve3(keys.map((k) => new THREE.Vector3(...k.target)), false, 'centripetal'),
})

/** Section stops the reduced-motion mode snaps between (instead of flying). */
const REDUCED_STOPS = [0, 0.4, 0.6, 1]

/** Piecewise-linear lookup in [progress, value] pairs. */
function interp(pairs: readonly (readonly [number, number])[], x: number) {
  if (x <= pairs[0][0]) return pairs[0][1]
  for (let i = 1; i < pairs.length; i++) {
    const [x1, y1] = pairs[i]
    const [x0, y0] = pairs[i - 1]
    if (x <= x1) return y0 + ((y1 - y0) * (x - x0)) / Math.max(1e-6, x1 - x0)
  }
  return pairs[pairs.length - 1][1]
}

type ChapterKey = keyof typeof chapters
const chapterCurves = Object.fromEntries(
  (Object.keys(chapters) as ChapterKey[]).map((id) => {
    const [ox, oy, oz] = worlds[id]
    const keys = chapters[id].cam.map((k) => ({
      pos: [k.pos[0] + ox, k.pos[1] + oy, k.pos[2] + oz] as [number, number, number],
      target: [k.target[0] + ox, k.target[1] + oy, k.target[2] + oz] as [number, number, number],
    }))
    return [id, curves(keys)]
  }),
) as Record<ChapterKey, ReturnType<typeof curves>>

/**
 * One rig drives the camera through every phase:
 *   gate  → fixed pose that fits the gate on any aspect ratio
 *   intro → GSAP-driven glide along camera.intro
 *   dwarka→ scroll progress (ScrollArea) along camera.scroll
 */
export function CameraRig({ reduced }: { reduced: boolean }) {
  const { camera, size, scene } = useThree()
  const phase = useStore((s) => s.phase)
  const intro = useMemo(() => curves(cam.intro), [])
  const journey = useMemo(() => curves(cam.scroll), [])
  const p = useMemo(() => new THREE.Vector3(), [])
  const t = useMemo(() => new THREE.Vector3(), [])
  const look = useMemo(() => new THREE.Vector3(), [])
  const lastStop = useMemo(() => ({ v: 0 }), [])
  const camWorld = useMemo(() => ({ last: anim.chapter as string }), [])

  useFrame(({ clock }, dt) => {
    if (import.meta.env.DEV) (window as unknown as { __scene: THREE.Scene }).__scene = scene
    const persp = camera as THREE.PerspectiveCamera
    const aspect = size.width / size.height
    const fov = aspect < 0.8 ? cam.fovPortrait : cam.fovLandscape
    if (persp.fov !== fov) {
      persp.fov = fov
      persp.updateProjectionMatrix()
    }

    // gate pose: back off until the gate fits horizontally
    const halfH = Math.tan(THREE.MathUtils.degToRad(fov / 2))
    const dist = Math.max(cam.gate.minDist, cam.gate.fitWidth / 2 / (halfH * aspect))
    intro.pos.points[0].set(0, cam.gate.y, dist)
    intro.target.points[0].set(0, cam.gate.targetY, 0)

    const inChapter = phase === 'dwarka' && anim.chapter !== 'journey'
    if (inChapter) {
      // a page section with its own 3D world (story, haldi, …): camera follows that section
      const id = anim.chapter as ChapterKey
      anim.chapterP = reduced ? anim.chapterTarget : THREE.MathUtils.damp(anim.chapterP, anim.chapterTarget, 3, dt)
      chapterCurves[id].pos.getPoint(anim.chapterP, p)
      chapterCurves[id].target.getPoint(anim.chapterP, t)
      anim.dawn = interp(chapters[id].daylight, anim.chapterP)
      anim.scroll = anim.scrollTarget // the journey is complete while we're in a chapter
    } else if (phase === 'dwarka') {
      // damp the raw scroll so the camera glides rather than jumps
      let s = reduced ? anim.scrollTarget : THREE.MathUtils.damp(anim.scroll, anim.scrollTarget, 2.4, dt)
      if (reduced) {
        const stop = REDUCED_STOPS.reduce((acc, v) => (s >= v - 0.04 ? v : acc), 0)
        if (stop !== lastStop.v) {
          lastStop.v = stop
          useStore.getState().set({ fadeKey: useStore.getState().fadeKey + 1 })
        }
        s = stop
      }
      anim.scroll = s
      const r = THREE.MathUtils.smoothstep(s, rise.range[0], rise.range[1])
      anim.rise = 1 - Math.pow(1 - r, 3) // ease out: surges up, settles gently
      if (dawn.mode !== 'morning') anim.dawn = THREE.MathUtils.smoothstep(s, dawn.range[0], dawn.range[1])
      journey.pos.getPoint(s, p)
      journey.target.getPoint(s, t)
    } else {
      intro.pos.getPoint(anim.intro, p)
      intro.target.getPoint(anim.intro, t)
    }

    // handheld sway (quieter on the gate, none for reduced motion)
    if (!reduced) {
      const e = clock.elapsedTime * cam.sway.speed
      const a = cam.sway.amp * (phase === 'gate' || phase === 'loading' ? 0.4 : 1)
      p.x += Math.sin(e * 1.1) * a
      p.y += Math.sin(e * 1.7 + 1) * a * 0.6
      t.x += Math.sin(e * 0.7 + 2) * a * 0.5
    }

    if (camWorld.last !== anim.chapter) {
      // switching worlds happens behind an opaque band: jump straight there
      camWorld.last = anim.chapter
      camera.position.copy(p)
      look.copy(t)
    } else if (phase === 'dwarka' && !reduced) {
      camera.position.lerp(p, 1 - Math.exp(-6 * dt))
      look.lerp(t, 1 - Math.exp(-6 * dt))
    } else {
      camera.position.copy(p)
      look.copy(t)
    }
    camera.lookAt(look)

    if (dawn.mode === 'morning' && !inChapter) anim.dawn = 1

    // fog follows the journey: tight around the shrine, open over the sea
    const fog = scene.fog as THREE.Fog | null
    const fogs = dawn.mode === 'morning' ? render.fogMorning : render.fog
    if (fog && inChapter) {
      fog.near = 40
      fog.far = 520
    } else if (fog) {
      const k =
        phase === 'dwarka'
          ? THREE.MathUtils.smoothstep(anim.scroll, 0.12, 0.36)
          : 0
      const g = phase === 'gate' || phase === 'loading' ? fogs.gate : fogs.ganesh
      fog.near = THREE.MathUtils.lerp(g.near, fogs.dwarka.near, k)
      fog.far = THREE.MathUtils.lerp(g.far, fogs.dwarka.far, k)
    }
  })
  return null
}

/**
 * The scripted intro. Triggered when phase becomes 'opening' (bell tapped):
 * doors swing, light spills, then the camera glides into the sanctum.
 */
export function Director({ reduced }: { reduced: boolean }) {
  const phase = useStore((s) => s.phase)
  const set = useStore((s) => s.set)
  const tlRef = useRef<gsap.core.Timeline | null>(null)
  useEffect(() => () => void tlRef.current?.kill(), [])

  useEffect(() => {
    // started once; later phase changes must not kill the running timeline
    if (phase !== 'opening' || tlRef.current) return
    const tl = (tlRef.current = gsap.timeline())
    tl.to(anim, { spill: 1, duration: 1.2, ease: 'sine.out' }, timings.doorsOpenDelay * 0.5)
    tl.to(anim, { doors: 1, duration: timings.doorsOpen, ease: 'power2.inOut' }, timings.doorsOpenDelay)
    if (reduced) {
      // cross-fade instead of flying: fade out, jump into the sanctum, fade in
      tl.call(() => set({ fadeKey: useStore.getState().fadeKey + 1 }), [], timings.doorsOpenDelay + 1.2)
      tl.set(anim, { intro: 1 }, timings.doorsOpenDelay + 1.6)
      tl.call(() => set({ phase: 'ganesh', arrived: true }), [], timings.doorsOpenDelay + 1.7)
    } else {
      const start = timings.doorsOpenDelay + timings.doorsOpen * 0.55
      tl.call(() => set({ phase: 'ganesh' }), [], start)
      tl.to(anim, { intro: 1, duration: timings.ganeshGlide, ease: 'power2.inOut' }, start)
      tl.call(() => set({ arrived: true }))
    }
  }, [phase, reduced, set])

  // Unlock scroll once the shloka has been shown.
  const arrived = useStore((s) => s.arrived)
  useEffect(() => {
    if (!arrived) return
    const id = window.setTimeout(() => set({ phase: 'dwarka' }), timings.scrollCueDelay * 1000)
    return () => window.clearTimeout(id)
  }, [arrived, set])

  return null
}
