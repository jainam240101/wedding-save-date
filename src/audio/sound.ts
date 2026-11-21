import { Howl, Howler } from 'howler'
import { create } from 'zustand'
import { assets, timings } from '../config/scene'

/**
 * Howler wrapper. Missing / undecodable files → silence, never a crash.
 * The bell tap is the user gesture that unlocks audio on iOS, so `enter()`
 * must be called synchronously from that tap handler.
 */

const MUTE_KEY = 'jt-muted'

function readMuted(): boolean {
  try {
    return localStorage.getItem(MUTE_KEY) === '1'
  } catch {
    return false
  }
}

export const useSound = create<{ muted: boolean; toggle: () => void }>((set, get) => ({
  muted: readMuted(),
  toggle: () => {
    const muted = !get().muted
    Howler.mute(muted)
    try {
      localStorage.setItem(MUTE_KEY, muted ? '1' : '0')
    } catch {
      /* private mode */
    }
    set({ muted })
  },
}))

let bell: Howl | null = null
let flute: Howl | null = null

function make(src: string, opts: Partial<ConstructorParameters<typeof Howl>[0]> = {}): Howl | null {
  try {
    const h = new Howl({ src: [src], preload: true, ...opts })
    h.once('loaderror', () => {
      if (import.meta.env.DEV) console.info(`[sound] ${src} missing or unreadable — staying silent`)
    })
    return h
  } catch {
    return null
  }
}

/** Start fetching audio early (during the loading screen). Safe to call twice. */
export function preloadSound() {
  if (bell) return
  Howler.mute(readMuted())
  bell = make(assets.audio.bell, { volume: timings.bellVolume })
  flute = make(assets.audio.flute, { loop: true, volume: 0 })
}

/** Call from the bell tap. Unlocks iOS audio, rings, fades the flute in. */
export function enter() {
  preloadSound()
  try {
    const ctx = Howler.ctx
    if (ctx && ctx.state !== 'running') void ctx.resume()
  } catch {
    /* ignore */
  }
  try {
    if (bell?.state() === 'loaded') bell.play()
    else bell?.once('load', () => bell?.play())
  } catch {
    /* ignore */
  }
  window.setTimeout(() => {
    try {
      const startFlute = () => {
        if (!flute) return
        flute.play()
        flute.fade(0, timings.fluteVolume, timings.fluteFadeIn * 1000)
      }
      if (flute?.state() === 'loaded') startFlute()
      else flute?.once('load', startFlute)
    } catch {
      /* ignore */
    }
  }, timings.doorsOpenDelay * 1000)
  try {
    navigator.vibrate?.([30, 40, 60])
  } catch {
    /* iOS: no vibrate */
  }
}

/** A soft bell (e.g. when a guest accepts the invitation). Silent if the bell file is missing. */
export function softBell(volume = 0.35) {
  try {
    if (!bell || bell.state() !== 'loaded') return
    const id = bell.play()
    bell.volume(volume, id)
  } catch {
    /* ignore */
  }
}
