import { motion } from 'framer-motion'
import { useEffect, useRef, useState } from 'react'
import { saveTheDate, weddingDate } from '../config/content'
import { anim } from '../state/anim'

const REVEAL_AT = 0.5 // fraction scratched before the rest clears itself

/**
 * "Save the Date" scratch card: a gold foil you scratch with a finger or mouse.
 * Once about half is cleared the foil dissolves, petals start falling and (on Android)
 * the phone gives a little buzz.
 */
export function ScratchCard() {
  const canvas = useRef<HTMLCanvasElement>(null)
  const [revealed, setRevealed] = useState(false)

  useEffect(() => {
    const c = canvas.current
    if (!c) return
    const ctx = c.getContext('2d', { willReadFrequently: true })!
    const dpr = Math.min(2, window.devicePixelRatio || 1)
    const paint = () => {
      const { width, height } = c.getBoundingClientRect()
      c.width = Math.round(width * dpr)
      c.height = Math.round(height * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      // brushed gold foil
      const g = ctx.createLinearGradient(0, 0, width, height)
      g.addColorStop(0, '#b8862b')
      g.addColorStop(0.3, '#f3d27a')
      g.addColorStop(0.5, '#c99a3a')
      g.addColorStop(0.75, '#f6dc8c')
      g.addColorStop(1, '#a87522')
      ctx.globalCompositeOperation = 'source-over'
      ctx.fillStyle = g
      ctx.fillRect(0, 0, width, height)
      ctx.globalAlpha = 0.18
      for (let i = 0; i < 220; i++) {
        ctx.fillStyle = i % 2 ? '#fff6d0' : '#7a5214'
        ctx.fillRect(Math.random() * width, Math.random() * height, Math.random() * 40 + 4, 1)
      }
      ctx.globalAlpha = 1
      ctx.fillStyle = 'rgba(90, 55, 10, 0.85)'
      ctx.textAlign = 'center'
      ctx.font = '600 15px Cinzel, serif'
      ctx.fillText(saveTheDate.hint.toUpperCase(), width / 2, height / 2 + 5)
      ctx.font = '22px serif'
      ctx.fillText('✦', width / 2, height / 2 - 22)
    }
    paint()

    let drawing = false
    let last: [number, number] | null = null
    let strokes = 0
    const pos = (e: PointerEvent): [number, number] => {
      const r = c.getBoundingClientRect()
      return [e.clientX - r.left, e.clientY - r.top]
    }
    const scratch = (e: PointerEvent) => {
      const [x, y] = pos(e)
      ctx.globalCompositeOperation = 'destination-out'
      ctx.lineCap = 'round'
      ctx.lineJoin = 'round'
      ctx.lineWidth = 38
      ctx.beginPath()
      ctx.moveTo(...(last ?? [x, y]))
      ctx.lineTo(x, y)
      ctx.stroke()
      last = [x, y]
      if (++strokes % 8 === 0) check()
    }
    const check = () => {
      const { data } = ctx.getImageData(0, 0, c.width, c.height)
      let clear = 0
      let n = 0
      for (let i = 3; i < data.length; i += 4 * 16) {
        n++
        if (data[i] < 40) clear++
      }
      if (clear / n > REVEAL_AT) reveal()
    }
    const down = (e: PointerEvent) => {
      drawing = true
      last = null
      c.setPointerCapture(e.pointerId)
      scratch(e)
    }
    const move = (e: PointerEvent) => drawing && scratch(e)
    const up = () => {
      drawing = false
      last = null
      check()
    }
    let done = false
    const reveal = () => {
      if (done) return
      done = true
      setRevealed(true)
      anim.petalsAt = performance.now()
      try {
        navigator.vibrate?.([20, 30, 40])
      } catch {
        /* iOS */
      }
    }
    c.addEventListener('pointerdown', down)
    c.addEventListener('pointermove', move)
    c.addEventListener('pointerup', up)
    c.addEventListener('pointercancel', up)
    window.addEventListener('resize', paint)
    return () => {
      c.removeEventListener('pointerdown', down)
      c.removeEventListener('pointermove', move)
      c.removeEventListener('pointerup', up)
      c.removeEventListener('pointercancel', up)
      window.removeEventListener('resize', paint)
    }
  }, [])

  const { day, month, year } = weddingDate.dateParts
  return (
    <motion.div
      className="paper-card scratch-wrap"
      initial={{ opacity: 0, y: 30 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.4 }}
      transition={{ duration: 1.1 }}
    >
      <p className="cinzel card-kicker">{saveTheDate.heading}</p>
      <div className="scratch">
        <div className="scratch-under">
          <span className="sd-weekday">{weddingDate.weekday}</span>
          <span className="sd-day">{day}</span>
          <span className="sd-month">
            {month} {year}
          </span>
        </div>
        <motion.canvas
          ref={canvas}
          className="scratch-foil"
          animate={revealed ? { opacity: 0, scale: 1.04 } : { opacity: 1 }}
          transition={{ duration: 0.9 }}
          style={{ pointerEvents: revealed ? 'none' : 'auto' }}
          aria-label="Scratch to reveal the date"
        />
      </div>
      <p className="card-note">{revealed ? saveTheDate.revealed : 'Use your finger to scratch the gold'}</p>
      {!revealed && (
        <button className="link-btn" onClick={() => {
          setRevealed(true)
          anim.petalsAt = performance.now()
        }}>
          Just show me
        </button>
      )}
    </motion.div>
  )
}
