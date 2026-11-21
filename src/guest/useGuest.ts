import { create } from 'zustand'
import { lookupGuest, lookupSettings, type Guest, type Rsvp, type RsvpSettings } from './api'
import { formatNames } from './formatNames'

/**
 * Who is visiting. Started once, from main.tsx, as the page loads (in parallel with the 3D
 * assets; it never blocks the doors). A failed or slow lookup silently falls back to `generic`.
 *
 *   loading  → lookup in flight (shown as the generic site meanwhile)
 *   guest    → a known personal link: names, note, existing RSVP
 *   generic  → no code in the link
 *   notFound → a code that isn't in the sheet   ┐ both behave like `generic`
 *   error    → timeout / network / bad reply     ┘ (no error is shown)
 */
export type GuestStatus = 'loading' | 'guest' | 'generic' | 'notFound' | 'error'

type GuestState = {
  status: GuestStatus
  code: string | null
  guest: Guest | null
  settings: RsvpSettings | null
  /** after a successful RSVP: keep the guest (and its cache) in step */
  setRsvp: (rsvp: Rsvp) => void
}

export const useGuest = create<GuestState>((set, get) => ({
  status: 'loading',
  code: null,
  guest: null,
  settings: null,
  setRsvp: (rsvp) => {
    const g = get().guest
    if (!g) return
    const guest = { ...g, rsvp }
    set({ guest })
    writeCache(guest.code, { guest, settings: get().settings })
  },
}))

/** `?g=priya-rahul`, or `#g=priya-rahul` (some chat apps mangle query strings). Lower-cased, trimmed. */
export function codeFromUrl(loc: Pick<Location, 'search' | 'hash'> = window.location): string | null {
  const fromQuery = new URLSearchParams(loc.search).get('g')
  const fromHash = loc.hash.includes('g=') ? new URLSearchParams(loc.hash.replace(/^#\/?/, '')).get('g') : null
  const code = (fromQuery ?? fromHash ?? '').trim().toLowerCase()
  return code && /^[a-z0-9][a-z0-9-]{0,79}$/.test(code) ? code : null
}

const CACHE = 'guest:'
type Cached = { guest: Guest; settings: RsvpSettings | null }
function readCache(code: string): Cached | null {
  try {
    const raw = sessionStorage.getItem(CACHE + code)
    return raw ? (JSON.parse(raw) as Cached) : null
  } catch {
    return null
  }
}
function writeCache(code: string, v: Cached) {
  try {
    sessionStorage.setItem(CACHE + code, JSON.stringify(v))
  } catch {
    /* private mode / quota: fine, we just look it up again next time */
  }
}

/** Browser tab: "Priya & Rahul — you're invited · Toshita & Jainam" */
function personaliseTitle(g: Guest) {
  const names = formatNames(g.names)
  if (names) document.title = `${names} — you’re invited · Toshita & Jainam`
}

let started = false
/** Kick off the lookup (idempotent). Call as early as possible. */
export function startGuestLookup() {
  if (started) return
  started = true
  const code = codeFromUrl()
  const set = useGuest.setState

  if (!code) {
    set({ status: 'generic', code: null })
    void lookupSettings().then((settings) => set({ settings }))
    return
  }
  set({ status: 'loading', code })
  const cached = readCache(code)
  if (cached) {
    set({ status: 'guest', guest: cached.guest, settings: cached.settings })
    personaliseTitle(cached.guest)
    return
  }
  lookupGuest(code)
    .then((r) => {
      if (r.kind === 'guest') {
        set({ status: 'guest', guest: r.guest, settings: r.settings })
        personaliseTitle(r.guest)
        writeCache(code, { guest: r.guest, settings: r.settings })
      } else {
        set({ status: 'notFound', settings: r.settings })
        if (!r.settings) void lookupSettings().then((settings) => set({ settings }))
      }
    })
    .catch(() => {
      set({ status: 'error' })
      void lookupSettings().then((settings) => set({ settings }))
    })
}

/** The personal guest, or null for everyone else (generic, still loading, not found, error). */
export const useKnownGuest = () => useGuest((s) => (s.status === 'guest' ? s.guest : null))
