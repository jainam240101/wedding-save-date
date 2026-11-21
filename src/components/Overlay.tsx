import { useProgress } from '@react-three/drei'
import { AnimatePresence, motion } from 'framer-motion'
import { useEffect, useState } from 'react'
import { useSound, enter } from '../audio/sound'
import { copy, sections, timings } from '../config/scene'
import { anim } from '../state/anim'
import { CornerFlags } from './CornerFlags'
import { inRange, useStore } from '../state/store'
import { formatNames } from '../guest/formatNames'
import { useKnownGuest } from '../guest/useGuest'

const ease = [0.22, 0.61, 0.36, 1] as const
const fade = {
  initial: { opacity: 0, y: 14, filter: 'blur(6px)' },
  animate: { opacity: 1, y: 0, filter: 'blur(0px)' },
  exit: { opacity: 0, y: -10, filter: 'blur(6px)' },
  transition: { duration: 1.4, ease },
}

/** Staggered lines delay their entrance, but must leave promptly (no inherited delay). */
const exitNow = { opacity: 0, y: -10, filter: 'blur(6px)', transition: { duration: 0.6, delay: 0 } }

type Section = 'none' | 'krishna'

/** Reads the non-reactive scroll value each frame; re-renders only when the section changes. */
function useScrollSection() {
  const [state, setState] = useState<{ section: Section; top: boolean }>({ section: 'none', top: true })
  useEffect(() => {
    let id = 0
    const tick = () => {
      const s = anim.scroll
      const section: Section = anim.chapter === 'journey' && inRange(s, sections.krishna) ? 'krishna' : 'none'
      const top = anim.chapter === 'journey' && anim.scrollTarget < 0.02 && s < 0.02
      setState((p) => (p.section === section && p.top === top ? p : { section, top }))
      id = requestAnimationFrame(tick)
    }
    id = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(id)
  }, [])
  return state
}

function Loader() {
  const { progress } = useProgress()
  return (
    <motion.div className="loader" exit={{ opacity: 0 }} transition={{ duration: 1 }}>
      <div className="loader-om">॥ श्री ॥</div>
      <div className="loader-bar">
        <div style={{ transform: `scaleX(${Math.max(0.04, progress / 100)})` }} />
      </div>
      <div className="loader-pct">{Math.round(progress)}%</div>
    </motion.div>
  )
}

export function Overlay() {
  const phase = useStore((s) => s.phase)
  const arrived = useStore((s) => s.arrived)
  const fadeKey = useStore((s) => s.fadeKey)
  const set = useStore((s) => s.set)
  const { muted, toggle } = useSound()
  const guest = useKnownGuest()
  const { section, top } = useScrollSection()

  const ring = () => {
    if (phase !== 'gate') return
    enter() // must run inside the tap for iOS audio unlock
    set({ phase: 'opening', rungAt: performance.now() })
  }

  /** Skip the gate, the glide and the journey: land on the Save the Date card. */
  const skipToDate = () => {
    if (phase !== 'gate') return
    enter() // bell + flute (inside the tap, for iOS audio)
    Object.assign(anim, { doors: 1, spill: 1, intro: 1, scroll: 1, scrollTarget: 1 })
    set({ phase: 'dwarka', arrived: true, jumpTo: 'saveDate', rungAt: performance.now() })
  }

  const showShloka = arrived && (phase === 'ganesh' || (phase === 'dwarka' && top))
  const showCue = phase === 'dwarka' && top

  return (
    <>
      <AnimatePresence>{phase === 'loading' && <Loader key="loader" />}</AnimatePresence>

      {/* gate: tap anywhere to ring */}
      <AnimatePresence>
        {phase === 'gate' && (
          <motion.button key="gate" className="gate-tap" onClick={ring} aria-label={copy.gate.prompt} {...fade} exit={{ opacity: 0 }}>
            <span className="gate-prompt">
              {/* personal invite: "Dear Priya & Rahul," (plain text, never HTML) */}
              <AnimatePresence>
                {guest && guest.names.length > 0 && (
                  <motion.span
                    key="dear"
                    className="gate-dear"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 1.2, ease }}
                  >
                    <span className="dear-names">Dear {formatNames(guest.names)},</span>
                    {guest.note && <span className="dear-note">{guest.note}</span>}
                  </motion.span>
                )}
              </AnimatePresence>
              <span className="deva small-deva">{copy.gate.kicker}</span>
              <span className="cinzel gate-line">{copy.gate.prompt}</span>
              <span className="pulse" />
            </span>
          </motion.button>
        )}
      </AnimatePresence>
      <AnimatePresence>
        {phase === 'gate' && (
          <motion.button
            key="skip"
            className="skip-btn"
            onClick={skipToDate}
            initial={{ opacity: 0, x: 12 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 1, delay: 1.2 }}
          >
            {copy.gate.skip} <span aria-hidden>→</span>
          </motion.button>
        )}
      </AnimatePresence>

      {/* Scene 1: shloka */}
      <AnimatePresence>
        {showShloka && (
          <motion.div key="shloka" className="overlay top" exit={{ opacity: 0, transition: { duration: 0.8 } }}>
            <div className="scrim" />
            {copy.ganesh.lines.map((l, i) => (
              <motion.p
                key={l}
                className="deva shloka"
                {...fade}
                transition={{ ...fade.transition, delay: timings.shlokaStart + i * timings.shlokaLineStagger }}
                exit={exitNow}
              >
                {l}
              </motion.p>
            ))}
            <motion.p
              className="translit"
              {...fade}
              transition={{ ...fade.transition, delay: timings.shlokaStart + 2 * timings.shlokaLineStagger }}
              exit={exitNow}
            >
              {copy.ganesh.transliteration[0]}
              <br />
              {copy.ganesh.transliteration[1]}
            </motion.p>
            <motion.p
              className="deva salutation"
              {...fade}
              transition={{ ...fade.transition, delay: timings.shlokaStart + 2.6 * timings.shlokaLineStagger }}
              exit={exitNow}
            >
              {copy.ganesh.salutation}
            </motion.p>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showCue && (
          <motion.div key="cue" className="scroll-cue" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 1.2 }}>
            <span className="cinzel">{copy.ganesh.scrollCue}</span>
            <span className="cue-arrow">↓</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Scene 2: Dwarka copy */}
      <AnimatePresence mode="wait">
        {phase === 'dwarka' && section === 'krishna' && (
          <motion.div key="krishna" className="overlay top" {...fade}>
            <div className="scrim" />
            {copy.dwarka.shloka.map((l, i) => (
              <motion.p key={l} className="deva shloka" {...fade} transition={{ ...fade.transition, delay: 0.2 + i * 0.9 }} exit={exitNow}>
                {l}
              </motion.p>
            ))}
            <motion.p className="translit" {...fade} transition={{ ...fade.transition, delay: 1.9 }} exit={exitNow}>
              {copy.dwarka.transliteration[0]}
              <br />
              {copy.dwarka.transliteration[1]}
            </motion.p>
            <motion.p className="serif-italic" {...fade} transition={{ ...fade.transition, delay: 2.5 }} exit={exitNow}>
              {copy.dwarka.blessingEn}
            </motion.p>
          </motion.div>
        )}
      </AnimatePresence>


      {phase !== 'loading' && <CornerFlags />}

      {phase !== 'loading' && phase !== 'gate' && (
        <button className="mute" onClick={toggle} aria-label={muted ? 'Unmute' : 'Mute'}>
          {muted ? (
            <svg viewBox="0 0 24 24" width="20" height="20"><path d="M4 9v6h4l5 4V5L8 9H4z" fill="currentColor" /><path d="M16 9l5 6M21 9l-5 6" stroke="currentColor" strokeWidth="1.6" /></svg>
          ) : (
            <svg viewBox="0 0 24 24" width="20" height="20"><path d="M4 9v6h4l5 4V5L8 9H4z" fill="currentColor" /><path d="M16 8.5a5 5 0 010 7M18.5 6a8.5 8.5 0 010 12" stroke="currentColor" strokeWidth="1.6" fill="none" /></svg>
          )}
        </button>
      )}

      {/* reduced-motion cross-fades */}
      <AnimatePresence>
        {fadeKey > 0 && (
          <motion.div
            key={fadeKey}
            className="xfade"
            initial={{ opacity: 0 }}
            animate={{ opacity: [0, 1, 0] }}
            transition={{ duration: 1.1, times: [0, 0.4, 1] }}
          />
        )}
      </AnimatePresence>
    </>
  )
}
