import { AnimatePresence, motion } from 'framer-motion'
import { useEffect, useState } from 'react'
import { celebrations, families, footer, functions, saveTheDate, story, type FunctionInfo } from '../config/content'
import { copy, SAVE_THE_DATE_ONLY } from '../config/scene'
import { anim } from '../state/anim'
import { useStore } from '../state/store'
import { ScratchCard } from './ScratchCard'

/**
 * Everything after the 3D journey, as a normal scrolling page over the 3D background.
 * Sections with `data-chapter` switch the 3D world behind them (see ScrollArea); each is
 * preceded by an opaque `.band` so the world switch happens while the screen is covered.
 */

const rise = {
  initial: { opacity: 0, y: 30 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, amount: 0.35 },
  transition: { duration: 1.1, ease: [0.22, 0.61, 0.36, 1] as const },
}

function PersonCard({ p, delay }: { p: (typeof families)['groom'] | (typeof families)['bride']; delay: number }) {
  return (
    <motion.div className="person-card" {...rise} transition={{ ...rise.transition, delay }}>
      <p className="deva person-label">{p.label} परिचय</p>
      <h2 className="person-name">{p.name}</h2>
      <p className="person-role">{p.role}</p>
      <p className="person-rel">{p.relation}</p>
      <p className="person-parent">{p.parents[0]}</p>
      <p className="person-amp">&amp;</p>
      <p className="person-parent">{p.parents[1]}</p>
    </motion.div>
  )
}

function Families() {
  return (
    <section className="page-sec families">
      <motion.p className="deva families-kicker" {...rise}>
        {families.kicker}
      </motion.p>
      <div className="families-row">
        <PersonCard p={families.bride} delay={0.1} />
        <motion.div className="families-amp" {...rise} transition={{ ...rise.transition, delay: 0.35 }}>
          <span>&amp;</span>
        </motion.div>
        <PersonCard p={families.groom} delay={0.2} />
      </div>
      <motion.p className="families-together" {...rise} transition={{ ...rise.transition, delay: 0.5 }}>
        {families.together}
      </motion.p>
      <motion.p className="ribbon" {...rise} transition={{ ...rise.transition, delay: 0.7 }}>
        <span className="deva">सर्वे भवन्तु सुखिनः</span> — <em>May all be happy</em>
      </motion.p>
    </section>
  )
}

/** Caption that follows progress through the story chapter. */
function StoryCaptions() {
  const [i, setI] = useState(-1)
  useEffect(() => {
    let id = 0
    const tick = () => {
      const p = anim.chapter === 'story' ? anim.chapterTarget : -1
      let k = -1
      story.captions.forEach((c, n) => {
        if (p >= c.at) k = n
      })
      setI((prev) => (prev === k ? prev : k))
      id = requestAnimationFrame(tick)
    }
    id = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(id)
  }, [])
  const c = i >= 0 ? story.captions[i] : null
  return (
    <div className="sticky-cap">
      {c && (
        <motion.div key={i} className="story-cap" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.9 }}>
          <p className="cinzel card-kicker">{c.title}</p>
          <p className="story-text">{c.text}</p>
        </motion.div>
      )}
    </div>
  )
}

function Band({ kicker, title, text, bg, ink }: { kicker: string; title: string; text?: string; bg?: string; ink?: string }) {
  return (
    <section className="band" style={{ background: bg, color: ink }}>
      <motion.div className="band-inner" {...rise}>
        <p className="deva band-kicker">{kicker}</p>
        <h2 className="band-title">{title}</h2>
        {text && <p className="band-text">{text}</p>}
        <div className="band-ornament" aria-hidden>
          ✦
        </div>
      </motion.div>
    </section>
  )
}

function FunctionWorld({ f }: { f: FunctionInfo }) {
  return (
    <section className="chapter-sec fn" data-chapter={f.id} style={{ height: f.id === 'wedding' ? '320svh' : '240svh' }}>
      <div className="sticky-cap bottom">
        <motion.div className="fn-card" style={{ ['--accent' as string]: f.accent, ['--ink' as string]: f.ink }} {...rise}>
          <p className="deva fn-deva">{f.deva}</p>
          <h3 className="fn-name">{f.name}</h3>
          <p className="fn-tag">{f.tagline}</p>
          <dl className="fn-dl">
            <div>
              <dt>When</dt>
              <dd>{f.when}</dd>
            </div>
            <div>
              <dt>Where</dt>
              <dd>{f.where}</dd>
            </div>
            <div>
              <dt>Dress</dt>
              <dd>{f.dress}</dd>
            </div>
          </dl>
        </motion.div>
      </div>
    </section>
  )
}

export function PageSections() {
  // the page ends at the Save the Date card until it has been scratched
  const revealed = useStore((st) => st.dateRevealed)
  return (
    <div className="page">
      <Families />
      {/* save the date → (scratch) → countdown, calendar and location, all on one screen */}
      <section className="page-sec">
        <ScratchCard />
        <AnimatePresence>
          {revealed && (
            <motion.p
              className="next-cue"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 1.6, duration: 0.9 }}
            >
              {SAVE_THE_DATE_ONLY ? (
                saveTheDate.next
              ) : (
                <>
                  Scroll for our story <span aria-hidden>↓</span>
                </>
              )}
            </motion.p>
          )}
        </AnimatePresence>
      </section>
      {revealed && (SAVE_THE_DATE_ONLY ? <Footer /> : <RestOfPage />)}
    </div>
  )
}

function RestOfPage() {
  return (
    <>

      <Band kicker={story.kicker} title={story.title} text="Scroll to see how two paths became one." />
      <section className="chapter-sec" data-chapter="story" style={{ height: '520svh' }}>
        <StoryCaptions />
      </section>

      <Band kicker={celebrations.kicker} title={celebrations.title} text={celebrations.text} bg={functions[0].bg} ink={functions[0].ink} />
      <FunctionWorld f={functions[0]} />
      <Band kicker={functions[1].deva} title={functions[1].name} text={functions[1].tagline} bg={functions[1].bg} ink={functions[1].ink} />
      <FunctionWorld f={functions[1]} />
      <Band kicker={functions[2].deva} title={functions[2].name} text={functions[2].tagline} bg="#2a0a12" ink="#ffe9c4" />
      <FunctionWorld f={functions[2]} />

      <Footer />
    </>
  )
}

/** Closing band with the blessing, what comes next and the model credits. */
function Footer() {
  return (
    <footer className="band page-footer">
      <p className="deva band-kicker">॥ शुभ विवाह ॥</p>
      <p className="cinzel soon">{footer.soon}</p>
      <p className="credits">
        {copy.credits.text} ·{' '}
        {copy.credits.links.map((l, i) => (
          <span key={l.href}>
            {i > 0 && ' · '}
            <a href={l.href} target="_blank" rel="noreferrer">
              {l.label}
            </a>
          </span>
        ))}
      </p>
    </footer>
  )
}
