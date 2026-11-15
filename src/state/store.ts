import { create } from 'zustand'

/**
 * loading → gate → opening (bell rung, doors swinging) → ganesh (glide + shloka)
 *        → dwarka (scroll unlocked)
 */
export type Phase = 'loading' | 'gate' | 'opening' | 'ganesh' | 'dwarka'

type State = {
  phase: Phase
  /** 0–1 along the intro glide (driven by GSAP). */
  intro: number
  /** true once the glide has landed in the sanctum. */
  arrived: boolean
  /** 0–1 Dwarka scroll progress (damped). */
  scroll: number
  /** Time (performance.now) the bell was rung. */
  rungAt: number
  /** Low-power mode chosen by PerformanceMonitor. */
  lowPower: boolean
  /** Bumped to trigger a black cross-fade (reduced-motion transitions). */
  fadeKey: number
  /** The Save the Date card has been scratched: the rest of the page (Our Story onward) opens up. */
  dateRevealed: boolean
  /** Set by the gate's "Go directly to Save the Date": ScrollArea scrolls there once the page is ready. */
  jumpTo: 'saveDate' | null
  setPhase: (p: Phase) => void
  set: (s: Partial<State>) => void
}

export const useStore = create<State>((set) => ({
  phase: 'loading',
  intro: 0,
  arrived: false,
  scroll: 0,
  rungAt: 0,
  lowPower: false,
  fadeKey: 0,
  dateRevealed: false,
  jumpTo: null,
  setPhase: (phase) => set({ phase }),
  set: (s) => set(s),
}))

export const inRange = (v: number, [a, b]: readonly [number, number]) => v >= a && v < b

if (import.meta.env.DEV) (window as unknown as { __store: typeof useStore }).__store = useStore
