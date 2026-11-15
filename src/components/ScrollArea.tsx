import { useEffect, useRef } from 'react'
import { camera } from '../config/scene'
import { anim } from '../state/anim'
import { useStore } from '../state/store'

/**
 * Native scroll layer over the canvas. Scroll moves the camera, not the page:
 * this element scrolls a tall empty spacer and we read its progress (0–1).
 * Locked (overflow hidden) until the Ganesh intro has finished.
 */
export function ScrollArea() {
  const ref = useRef<HTMLDivElement>(null)
  const phase = useStore((s) => s.phase)
  const unlocked = phase === 'dwarka'

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const on = () => {
      const max = el.scrollHeight - el.clientHeight
      anim.scrollTarget = max > 0 ? el.scrollTop / max : 0
    }
    el.addEventListener('scroll', on, { passive: true })
    return () => el.removeEventListener('scroll', on)
  }, [])

  useEffect(() => {
    if (!unlocked && ref.current) ref.current.scrollTop = 0
  }, [unlocked])

  return (
    <div ref={ref} className="scroll-area" style={{ overflowY: unlocked ? 'auto' : 'hidden' }}>
      <div style={{ height: `${camera.scrollPages * 100}svh` }} />
    </div>
  )
}
