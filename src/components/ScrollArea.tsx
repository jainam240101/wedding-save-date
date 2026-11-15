import { useEffect, useRef } from 'react'
import { camera, type ChapterId } from '../config/scene'
import { anim } from '../state/anim'
import { useStore } from '../state/store'
import { PageSections } from './PageSections'

/**
 * Native scroll layer over the canvas. Scroll moves the camera, not the page — at first:
 *
 *  1. a tall empty spacer: scrolling it drives the 3D journey (anim.scrollTarget 0 → 1)
 *  2. then real page sections scroll over the 3D background. Sections marked
 *     `data-chapter="story|haldi|…"` switch the 3D world behind them; each is preceded by
 *     a full-screen opaque band, so the switch happens while the screen is covered.
 *
 * Locked (overflow hidden) until the Ganesh intro has finished.
 */
export function ScrollArea() {
  const ref = useRef<HTMLDivElement>(null)
  const spacer = useRef<HTMLDivElement>(null)
  const phase = useStore((s) => s.phase)
  const unlocked = phase === 'dwarka'

  useEffect(() => {
    const el = ref.current
    if (!el) return
    let raf = 0
    const measure = () => {
      raf = 0
      const vh = el.clientHeight
      const top = el.scrollTop
      const J = spacer.current?.offsetHeight ?? 1
      // the journey finishes exactly as the first page section fills the screen
      anim.scrollTarget = Math.min(1, Math.max(0, top / J))

      let chapter: ChapterId = 'journey'
      let p = 0
      el.querySelectorAll<HTMLElement>('[data-chapter]').forEach((sec) => {
        const r = sec.getBoundingClientRect()
        const t = r.top - el.getBoundingClientRect().top
        if (t <= vh) {
          chapter = sec.dataset.chapter as ChapterId
          p = Math.min(1, Math.max(0, -t / Math.max(1, r.height - vh)))
        }
      })
      if (chapter !== anim.chapter) anim.chapterP = p // jump, don't glide, into a new world
      anim.chapter = chapter
      anim.chapterTarget = p
    }
    const on = () => {
      if (!raf) raf = requestAnimationFrame(measure)
    }
    el.addEventListener('scroll', on, { passive: true })
    window.addEventListener('resize', on)
    measure()
    return () => {
      el.removeEventListener('scroll', on)
      window.removeEventListener('resize', on)
      if (raf) cancelAnimationFrame(raf)
    }
  }, [])

  useEffect(() => {
    if (!unlocked && ref.current) ref.current.scrollTop = 0
  }, [unlocked])

  // "Go directly to Save the Date" (from the gate): jump straight to that section once it exists
  const jumpTo = useStore((s) => s.jumpTo)
  useEffect(() => {
    if (!unlocked || jumpTo !== 'saveDate') return
    let tries = 0
    let id = 0
    const go = () => {
      const el = ref.current
      const sec = el?.querySelector('.scratch-wrap')?.closest('section')
      if (!el || !sec) {
        if (tries++ < 60) id = requestAnimationFrame(go)
        return
      }
      el.scrollTop += sec.getBoundingClientRect().top - el.getBoundingClientRect().top
      useStore.getState().set({ jumpTo: null })
    }
    id = requestAnimationFrame(go)
    return () => cancelAnimationFrame(id)
  }, [unlocked, jumpTo])

  return (
    <div ref={ref} className="scroll-area" style={{ overflowY: unlocked ? 'auto' : 'hidden' }}>
      <div ref={spacer} style={{ height: `${camera.scrollPages * 100}svh` }} />
      {unlocked && <PageSections />}
    </div>
  )
}
