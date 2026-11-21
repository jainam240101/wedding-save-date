/**
 * Talks to the Google Apps Script web app bound to the wedding sheet (see apps-script/Code.gs and
 * docs/SHEET_SETUP.md). The site stays static; this is the only backend.
 *
 *   GET  <url>?code=priya-rahul  → that one guest (never a list)
 *   GET  <url>                   → RSVP settings only (for visitors without a personal link)
 *   POST <url>                   → save an RSVP. Body: JSON sent as text/plain, so the browser
 *                                  sends no CORS preflight (Apps Script can't answer OPTIONS).
 *
 * Mock mode (src/data/mockGuests.json, nothing is sent anywhere) is used in `npm run dev` when
 * VITE_SHEET_API_URL is not set, or with ?mock=1. A production build without the URL shows the
 * generic site and an "RSVPs aren't open yet" message instead of pretending to save RSVPs.
 */
import mock from '../data/mockGuests.json'
import { splitNames } from './formatNames'

export type Attending = 'yes' | 'no'

export type Rsvp = {
  attending: Attending
  guestCount: number
  dietary: string
  message: string
}

export type Guest = {
  code: string
  names: string[]
  maxGuests: number
  note: string
  rsvp: Rsvp | null
}

export type RsvpSettings = {
  rsvpOpen: boolean
  deadline: string | null
  /** max party size for someone RSVPing without a personal link */
  openMaxGuests: number
}

export type RsvpPayload = {
  /** personal-link code; omitted for visitors without a link */
  code?: string
  /** typed name; only for visitors without a link */
  name?: string
  attending: Attending
  guestCount: number
  dietary: string
  message: string
  /** browser name, recorded in the sheet's user_agent column (Apps Script can't see request headers) */
  userAgent?: string
}

export type LookupResult =
  | { kind: 'guest'; guest: Guest; settings: RsvpSettings }
  | { kind: 'notFound'; settings: RsvpSettings | null }
export type SubmitResult = { ok: true; rsvp: Rsvp } | { ok: false; error: string }

const URL_ = (import.meta.env.VITE_SHEET_API_URL as string | undefined)?.trim() || ''

export const MOCK =
  import.meta.env.DEV && (!URL_ || new URLSearchParams(window.location.search).get('mock') === '1')
/** No backend at all: production build without VITE_SHEET_API_URL. */
export const OFFLINE = !MOCK && !URL_

export const LIMITS = { name: 80, dietary: 200, message: 1000 } as const
const DEFAULT_SETTINGS: RsvpSettings = { rsvpOpen: true, deadline: null, openMaxGuests: 2 }

// ── helpers ──────────────────────────────────────────────────────────────────

/** fetch with a timeout; rejects on timeout, network failure or a non-2xx status */
async function fetchJson(url: string, init: RequestInit, ms: number): Promise<Record<string, unknown>> {
  const ctl = new AbortController()
  const id = window.setTimeout(() => ctl.abort(), ms)
  try {
    const r = await fetch(url, { ...init, redirect: 'follow', signal: ctl.signal })
    if (!r.ok) throw new Error(`http_${r.status}`)
    return (await r.json()) as Record<string, unknown>
  } finally {
    window.clearTimeout(id)
  }
}

const str = (v: unknown, max = 2000) => (typeof v === 'string' ? v.trim().slice(0, max) : '')
const int = (v: unknown, d: number) => {
  const n = Math.floor(Number(v))
  return Number.isFinite(n) ? n : d
}

function parseRsvp(v: unknown): Rsvp | null {
  if (!v || typeof v !== 'object') return null
  const o = v as Record<string, unknown>
  const attending = o.attending === 'yes' || o.attending === 'no' ? o.attending : null
  if (!attending) return null
  return {
    attending,
    guestCount: attending === 'yes' ? Math.max(1, int(o.guestCount, 1)) : 0,
    dietary: str(o.dietary, LIMITS.dietary),
    message: str(o.message, LIMITS.message),
  }
}

function parseSettings(o: Record<string, unknown>): RsvpSettings {
  return {
    rsvpOpen: o.rsvpOpen !== false,
    deadline: typeof o.deadline === 'string' && o.deadline ? o.deadline : null,
    openMaxGuests: Math.min(10, Math.max(1, int(o.openMaxGuests, DEFAULT_SETTINGS.openMaxGuests))),
  }
}

function parseGuest(o: Record<string, unknown>, code: string): Guest {
  const names = splitNames((o.names as string | string[]) ?? '')
  return {
    code: str(o.code) || code,
    names,
    maxGuests: Math.min(20, Math.max(1, int(o.maxGuests, names.length || 1))),
    note: str(o.note, 300),
    rsvp: parseRsvp(o.rsvp),
  }
}

const sleep = (ms: number) => new Promise((r) => window.setTimeout(r, ms))

// ── mock backend (dev only; keeps submitted RSVPs for this browser tab) ──────

type MockRow = { names: string; maxGuests: number; note: string; rsvp: Rsvp | null }
const mockRows = mock.guests as Record<string, MockRow>
const mockSaved = (): Record<string, Rsvp> => {
  try {
    return JSON.parse(sessionStorage.getItem('mock:rsvps') || '{}')
  } catch {
    return {}
  }
}
const mockSettings = (): RsvpSettings => {
  const q = new URLSearchParams(window.location.search)
  return { ...parseSettings(mock.settings as Record<string, unknown>), rsvpOpen: q.get('closed') !== '1' }
}

// ── API ──────────────────────────────────────────────────────────────────────

/** Look up one guest by code. Throws on timeout / network error (the caller falls back to generic). */
export async function lookupGuest(code: string): Promise<LookupResult> {
  if (MOCK) {
    await sleep(350)
    const row = mockRows[code]
    if (!row) return { kind: 'notFound', settings: mockSettings() }
    const saved = mockSaved()[code]
    return { kind: 'guest', guest: parseGuest({ ...row, code, rsvp: saved ?? row.rsvp }, code), settings: mockSettings() }
  }
  if (OFFLINE) return { kind: 'notFound', settings: null }
  const o = await fetchJson(`${URL_}?code=${encodeURIComponent(code)}`, { method: 'GET' }, 5000)
  if (o.ok !== true) return { kind: 'notFound', settings: o.error === 'not_found' ? parseSettings(o) : null }
  return { kind: 'guest', guest: parseGuest(o, code), settings: parseSettings(o) }
}

/** RSVP settings for visitors without a personal link. Never throws (falls back to defaults). */
export async function lookupSettings(): Promise<RsvpSettings> {
  if (MOCK) return mockSettings()
  if (OFFLINE) return { ...DEFAULT_SETTINGS, rsvpOpen: false }
  try {
    const o = await fetchJson(URL_, { method: 'GET' }, 5000)
    return o.ok === true ? parseSettings(o) : DEFAULT_SETTINGS
  } catch {
    return DEFAULT_SETTINGS
  }
}

/** Save an RSVP. Never throws: returns { ok:false, error } instead. */
export async function submitRsvp(p: RsvpPayload): Promise<SubmitResult> {
  const body: RsvpPayload = {
    ...(p.code ? { code: p.code } : { name: str(p.name, LIMITS.name) }),
    attending: p.attending,
    guestCount: p.attending === 'yes' ? Math.max(1, Math.floor(p.guestCount)) : 0,
    dietary: p.attending === 'yes' ? str(p.dietary, LIMITS.dietary) : '',
    message: str(p.message, LIMITS.message),
    userAgent: navigator.userAgent.slice(0, 300),
  }
  const rsvp: Rsvp = { attending: body.attending, guestCount: body.guestCount, dietary: body.dietary, message: body.message }

  if (MOCK) {
    await sleep(900)
    if (new URLSearchParams(window.location.search).get('mockfail') === '1') return { ok: false, error: 'network' }
    if (body.code) {
      const all = mockSaved()
      all[body.code] = rsvp
      try {
        sessionStorage.setItem('mock:rsvps', JSON.stringify(all))
      } catch {
        /* private mode */
      }
    }
    return { ok: true, rsvp }
  }
  if (OFFLINE) return { ok: false, error: 'rsvp_closed' }
  try {
    const o = await fetchJson(
      URL_,
      // text/plain keeps this a "simple" request: no preflight, which Apps Script can't answer
      { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body) },
      15000,
    )
    if (o.ok === true) return { ok: true, rsvp }
    return { ok: false, error: str(o.error) || 'unknown' }
  } catch {
    return { ok: false, error: 'network' }
  }
}
