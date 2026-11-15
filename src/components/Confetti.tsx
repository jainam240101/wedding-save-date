import { useEffect, useRef } from 'react'

const COLORS = ['#ff4f8b', '#ff86bd', '#e11d48', '#ffd000', '#ffb000', '#f3d27a', '#ff7a00', '#ffffff']

/**
 * A one-off confetti burst over the whole screen: paper pieces shoot up from two points
 * near the bottom, tumble, flutter and fall. Changing `fire` (to a new number) starts a burst.
 * Pure canvas, no library; skipped for reduced motion.
 */
export function Confetti({ fire }: { fire: number }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    if (!fire) return
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return
    const c = ref.current
    if (!c) return
    const ctx = c.getContext('2d')!
    const dpr = Math.min(2, window.devicePixelRatio || 1)
    const W = window.innerWidth
    const H = window.innerHeight
    c.width = W * dpr
    c.height = H * dpr
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

    type P = { x: number; y: number; vx: number; vy: number; r: number; vr: number; w: number; h: number; c: string; flip: number; vf: number }
    const pieces: P[] = []
    const n = W < 600 ? 140 : 220
    for (let i = 0; i < n; i++) {
      const left = i % 2 === 0
      // two cannons near the bottom corners, aimed up and inwards; a few from the middle top
      const fromTop = i % 7 === 0
      const a = fromTop ? Math.PI / 2 + (Math.random() - 0.5) * 1.2 : (left ? -1 : 1) * (0.25 + Math.random() * 0.45) - Math.PI / 2
      const sp = fromTop ? 2 + Math.random() * 3 : 11 + Math.random() * 9
      pieces.push({
        x: fromTop ? W * (0.2 + Math.random() * 0.6) : left ? W * 0.08 : W * 0.92,
        y: fromTop ? -20 : H * 0.92,
        vx: Math.cos(a) * sp * (fromTop ? 0.5 : 1) * (left || fromTop ? 1 : 1),
        vy: Math.sin(a) * sp,
        r: Math.random() * Math.PI,
        vr: (Math.random() - 0.5) * 0.3,
        w: 6 + Math.random() * 6,
        h: 9 + Math.random() * 8,
        c: COLORS[i % COLORS.length],
        flip: Math.random() * Math.PI,
        vf: 0.08 + Math.random() * 0.12,
      })
    }

    let id = 0
    const t0 = performance.now()
    let last = t0
    const frame = (now: number) => {
      const dt = Math.min(2, (now - last) / 16.7) // in 60 fps frames
      last = now
      ctx.clearRect(0, 0, W, H)
      let alive = 0
      for (const p of pieces) {
        p.vy += 0.32 * dt
        p.vx *= Math.pow(0.985, dt)
        p.vy = Math.min(p.vy, 3.2 + Math.sin(p.flip) * 0.8) // air resistance: flutter down slowly
        p.x += (p.vx + Math.sin(p.flip * 2) * 0.6) * dt
        p.y += p.vy * dt
        p.r += p.vr * dt
        p.flip += p.vf * dt
        if (p.y > H + 30) continue
        alive++
        ctx.save()
        ctx.translate(p.x, p.y)
        ctx.rotate(p.r)
        ctx.scale(1, Math.cos(p.flip)) // tumbling paper
        ctx.fillStyle = p.c
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h)
        ctx.restore()
      }
      if (alive > 0 && now - t0 < 9000) id = requestAnimationFrame(frame)
      else ctx.clearRect(0, 0, W, H)
    }
    id = requestAnimationFrame(frame)
    return () => {
      cancelAnimationFrame(id)
      ctx.clearRect(0, 0, W, H)
    }
  }, [fire])
  return <canvas ref={ref} className="confetti" aria-hidden />
}
