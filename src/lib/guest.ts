/**
 * Personalised guest links — STUB for a later part.
 *
 * Later: `?g=<code>` → GET `${features.appsScriptUrl}?g=<code>` → { names: "Priya & Rahul", ... }
 * and the RSVP form will POST to the same Apps Script URL.
 */
import { features } from '../config/scene'

export type Guest = { code: string; names?: string }

export function guestCodeFromUrl(): string | null {
  return new URLSearchParams(window.location.search).get('g')
}

export async function fetchGuest(code: string): Promise<Guest> {
  if (!features.appsScriptUrl) return { code }
  try {
    const r = await fetch(`${features.appsScriptUrl}?g=${encodeURIComponent(code)}`)
    return { code, ...(await r.json()) }
  } catch {
    return { code }
  }
}
