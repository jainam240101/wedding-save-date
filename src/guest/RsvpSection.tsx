import { AnimatePresence, motion } from 'framer-motion'
import { useEffect, useMemo, useState } from 'react'
import { softBell } from '../audio/sound'
import { rsvpCopy } from '../config/content'
import { anim } from '../state/anim'
import { LIMITS, submitRsvp, type Attending, type Rsvp } from './api'
import { formatNames } from './formatNames'
import { useGuest } from './useGuest'

/**
 * RSVP, after the Save the Date card.
 *
 * - Personal link (?g=…): "Priya & Rahul, will you join us?". Accept → party size (1…maxGuests),
 *   dietary notes, a message; decline → just a message. An earlier answer is shown with
 *   "Change my RSVP", which opens the form pre-filled. Saved to the sheet, one row per code.
 * - No personal link (or an unknown one): the same form, plus "Your name". Their answer is
 *   remembered in this browser so they can see/change it later.
 * - RSVPs closed (Settings → RSVP_OPEN = FALSE, or past RSVP_DEADLINE): a polite note instead.
 * - Errors keep everything typed and offer a retry.
 */

type Draft = { name: string; attending: Attending | null; guestCount: number; dietary: string; message: string }
type View = 'form' | 'summary' | 'thanks'

const OPEN_KEY = 'rsvp:open' // localStorage: { name, rsvp } for visitors without a personal link
const DRAFT_KEY = 'rsvp:draft:' // sessionStorage: what they've typed so far (survives a reload)

function load<T>(store: Storage | undefined, key: string): T | null {
  try {
    const raw = store?.getItem(key)
    return raw ? (JSON.parse(raw) as T) : null
  } catch {
    return null
  }
}
function save(store: Storage | undefined, key: string, v: unknown) {
  try {
    if (v === null) store?.removeItem(key)
    else store?.setItem(key, JSON.stringify(v))
  } catch {
    /* private mode: fine */
  }
}
const local = typeof window !== 'undefined' ? window.localStorage : undefined
const session = typeof window !== 'undefined' ? window.sessionStorage : undefined

const fromRsvp = (r: Rsvp | null, name = ''): Draft => ({
  name,
  attending: r?.attending ?? null,
  guestCount: r && r.attending === 'yes' ? r.guestCount : 1,
  dietary: r?.dietary ?? '',
  message: r?.message ?? '',
})

function deadlinePassed(deadline: string | null) {
  if (!deadline) return false
  const t = Date.parse(deadline)
  // the deadline day itself is still open: compare against the end of that day
  return Number.isFinite(t) && Date.now() > t + 24 * 3600 * 1000
}

export function RsvpSection() {
  const status = useGuest((s) => s.status)
  const guest = useGuest((s) => (s.status === 'guest' ? s.guest : null))
  const settings = useGuest((s) => s.settings)
  const setGuestRsvp = useGuest((s) => s.setRsvp)

  const personal = !!guest
  const names = guest ? formatNames(guest.names) : ''
  const maxGuests = guest ? guest.maxGuests : (settings?.openMaxGuests ?? 2)
  const closed = settings ? !settings.rsvpOpen || deadlinePassed(settings.deadline) : false
  const draftKey = DRAFT_KEY + (guest?.code ?? 'open')

  // the answer already on record (sheet for personal links, this browser for the rest)
  const openSaved = useMemo(() => (personal ? null : load<{ name: string; rsvp: Rsvp }>(local, OPEN_KEY)), [personal])
  const existing: Rsvp | null = guest ? guest.rsvp : (openSaved?.rsvp ?? null)

  const [view, setView] = useState<View>(existing ? 'summary' : 'form')
  const [draft, setDraft] = useState<Draft>(
    () => load<Draft>(session, draftKey) ?? fromRsvp(existing, openSaved?.name ?? ''),
  )
  const [sending, setSending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [last, setLast] = useState<Rsvp | null>(existing)

  // the guest lookup can finish after this mounts: pick up their saved answer then
  useEffect(() => {
    if (!guest) return
    setLast(guest.rsvp)
    if (guest.rsvp && view === 'form' && !load<Draft>(session, draftKey)) {
      setDraft(fromRsvp(guest.rsvp))
      setView('summary')
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [guest?.code])

  // keep the draft so nothing typed is ever lost (reload, error, closing the tab)
  useEffect(() => {
    if (view === 'form') save(session, draftKey, draft)
  }, [draft, view, draftKey])

  const update = (patch: Partial<Draft>) => {
    setError(null)
    setDraft((d) => ({ ...d, ...patch }))
  }
  const count = Math.min(maxGuests, Math.max(1, draft.guestCount))
  const nameOk = personal || draft.name.trim().length > 0
  const canSend = !!draft.attending && nameOk && !sending

  const send = async () => {
    if (!canSend || !draft.attending) return
    setSending(true)
    setError(null)
    const res = await submitRsvp({
      ...(guest ? { code: guest.code } : { name: draft.name }),
      attending: draft.attending,
      guestCount: draft.attending === 'yes' ? count : 0,
      dietary: draft.dietary,
      message: draft.message,
    })
    setSending(false)
    if (!res.ok) {
      setError(errorText(res.error))
      return
    }
    setLast(res.rsvp)
    if (guest) setGuestRsvp(res.rsvp)
    else save(local, OPEN_KEY, { name: draft.name.trim(), rsvp: res.rsvp })
    save(session, draftKey, null)
    setView('thanks')
    if (res.rsvp.attending === 'yes') {
      anim.petalsAt = performance.now()
      softBell()
    }
  }

  const heading = personal ? `${names}, ${rsvpCopy.question}` : rsvpCopy.questionGeneric

  return (
    <section className="page-sec rsvp-sec" id="rsvp">
      <motion.div
        className="paper-card rsvp-card"
        initial={{ opacity: 0, y: 30 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.3 }}
        transition={{ duration: 1.1 }}
      >
        <p className="cinzel card-kicker">{rsvpCopy.kicker}</p>
        {status === 'loading' ? (
          <p className="card-note rsvp-wait">{rsvpCopy.loading}</p>
        ) : closed && view !== 'thanks' ? (
          <>
            <h2 className="rsvp-title">{personal ? `Dear ${names},` : rsvpCopy.closedTitle}</h2>
            {last && <Summary rsvp={last} />}
            <p className="card-note">{rsvpCopy.closed}</p>
          </>
        ) : (
          <AnimatePresence mode="wait" initial={false}>
            {view === 'thanks' && last ? (
              <motion.div key="thanks" {...swap}>
                <h2 className="rsvp-title">{last.attending === 'yes' ? rsvpCopy.thanksYes : rsvpCopy.thanksNo}</h2>
                <Summary rsvp={last} />
                <button className="link-btn" onClick={() => setView('form')}>
                  {rsvpCopy.change}
                </button>
              </motion.div>
            ) : view === 'summary' && last ? (
              <motion.div key="summary" {...swap}>
                <h2 className="rsvp-title">{personal ? `Dear ${names},` : `Dear ${openSaved?.name ?? draft.name},`}</h2>
                <Summary rsvp={last} />
                <button
                  className="rsvp-secondary"
                  onClick={() => {
                    setDraft((d) => ({ ...fromRsvp(last, d.name) }))
                    setView('form')
                  }}
                >
                  {rsvpCopy.change}
                </button>
              </motion.div>
            ) : (
              <motion.form
                key="form"
                {...swap}
                className="rsvp-form"
                onSubmit={(e) => {
                  e.preventDefault()
                  void send()
                }}
              >
                <h2 className="rsvp-title">{heading}</h2>
                {!personal && (
                  <>
                    <label className="rsvp-label" htmlFor="rsvp-name">
                      {rsvpCopy.yourName}
                    </label>
                    <input
                      id="rsvp-name"
                      className="rsvp-input"
                      value={draft.name}
                      maxLength={LIMITS.name}
                      autoComplete="name"
                      placeholder={rsvpCopy.namePlaceholder}
                      onChange={(e) => update({ name: e.target.value })}
                    />
                  </>
                )}

                <div className="rsvp-choice" role="radiogroup" aria-label="Will you attend?">
                  {(['yes', 'no'] as const).map((a) => (
                    <button
                      key={a}
                      type="button"
                      role="radio"
                      aria-checked={draft.attending === a}
                      className={'rsvp-choice-btn' + (draft.attending === a ? ' on' : '') + (a === 'yes' ? ' yes' : ' no')}
                      onClick={() => update({ attending: a })}
                    >
                      <span className="rsvp-choice-icon" aria-hidden>
                        {a === 'yes' ? '💛' : '🪔'}
                      </span>
                      {a === 'yes' ? rsvpCopy.accept : rsvpCopy.decline}
                    </button>
                  ))}
                </div>

                <AnimatePresence initial={false}>
                  {draft.attending === 'yes' && (
                    <motion.div
                      key="yes-extra"
                      className="rsvp-more"
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.45 }}
                    >
                      {maxGuests > 1 && (
                        <div className="rsvp-row">
                          <span className="rsvp-label">{rsvpCopy.howMany}</span>
                          <div className="rsvp-step" aria-label="Number of guests">
                            <button type="button" aria-label="Fewer" disabled={count <= 1} onClick={() => update({ guestCount: count - 1 })}>
                              −
                            </button>
                            <span aria-live="polite">{count}</span>
                            <button type="button" aria-label="More" disabled={count >= maxGuests} onClick={() => update({ guestCount: count + 1 })}>
                              +
                            </button>
                          </div>
                        </div>
                      )}
                      <label className="rsvp-label" htmlFor="rsvp-diet">
                        {rsvpCopy.dietary}
                      </label>
                      <input
                        id="rsvp-diet"
                        className="rsvp-input"
                        value={draft.dietary}
                        maxLength={LIMITS.dietary}
                        placeholder={rsvpCopy.dietaryPlaceholder}
                        onChange={(e) => update({ dietary: e.target.value })}
                      />
                    </motion.div>
                  )}
                </AnimatePresence>

                {draft.attending && (
                  <>
                    <label className="rsvp-label" htmlFor="rsvp-msg">
                      {rsvpCopy.message}
                    </label>
                    <textarea
                      id="rsvp-msg"
                      className="rsvp-input rsvp-textarea"
                      value={draft.message}
                      maxLength={LIMITS.message}
                      rows={3}
                      placeholder={rsvpCopy.messagePlaceholder}
                      onChange={(e) => update({ message: e.target.value })}
                    />
                  </>
                )}

                {error && (
                  <p className="rsvp-error" role="alert">
                    {error}
                  </p>
                )}
                <button type="submit" className="rsvp-send" disabled={!canSend}>
                  {sending ? rsvpCopy.sending : error ? rsvpCopy.retry : rsvpCopy.send}
                </button>
                {!nameOk && draft.attending && <p className="rsvp-hint">{rsvpCopy.needName}</p>}
                {last && (
                  <button type="button" className="link-btn" onClick={() => setView('summary')}>
                    {rsvpCopy.keep}
                  </button>
                )}
              </motion.form>
            )}
          </AnimatePresence>
        )}
      </motion.div>
    </section>
  )
}

const swap = {
  initial: { opacity: 0, y: 10 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -8 },
  transition: { duration: 0.35 },
}

function Summary({ rsvp }: { rsvp: Rsvp }) {
  return (
    <div className="rsvp-summary">
      <p className="rsvp-answer">
        {rsvp.attending === 'yes'
          ? `${rsvpCopy.yourAnswerYes}${rsvp.guestCount > 1 ? ` · ${rsvp.guestCount} guests` : ''}`
          : rsvpCopy.yourAnswerNo}
      </p>
      {rsvp.dietary && <p className="rsvp-detail">Dietary: {rsvp.dietary}</p>}
      {rsvp.message && <p className="rsvp-detail">“{rsvp.message}”</p>}
    </div>
  )
}

function errorText(code: string) {
  switch (code) {
    case 'rsvp_closed':
    case 'deadline_passed':
      return rsvpCopy.errClosed
    case 'not_found':
      return rsvpCopy.errNotFound
    case 'invalid':
    case 'bad_request':
      return rsvpCopy.errInvalid
    default:
      return rsvpCopy.errNetwork
  }
}
