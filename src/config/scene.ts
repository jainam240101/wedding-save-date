/**
 * ─────────────────────────────────────────────────────────────────────────────
 *  ALL TUNABLES LIVE HERE.
 *  Camera keyframes, colours, timings, copy, asset paths.
 *  The important ones are also exposed in the leva panel during `npm run dev`
 *  (top-right). When you find values you like in leva, copy them back here.
 * ─────────────────────────────────────────────────────────────────────────────
 */

export type Vec3 = [number, number, number]

/** Prefix a public/ asset path with Vite's base URL (needed on GitHub Pages). */
export const asset = (p: string) => `${import.meta.env.BASE_URL}${p.replace(/^\//, '')}`

// ── Palette ──────────────────────────────────────────────────────────────────
export const colors = {
  midnight: '#0a0920',
  indigo: '#1b1846',
  gold: '#e9c46a',
  goldDeep: '#b8862b',
  diya: '#ff9a3c',
  flame: '#ffcf7a',
  lotus: '#f2a7c3',
  peacock: '#1f8a8a',
  moon: '#c9d6ff',
  ink: '#f6ecd6',
} as const

// ── Copy ─────────────────────────────────────────────────────────────────────
export const copy = {
  gate: {
    kicker: '॥ घंटानाद ॥',
    prompt: 'Ring the bell to enter',
    doorLeft: 'शुभ',
    doorRight: 'लाभ',
  },
  ganesh: {
    lines: ['वक्रतुण्ड महाकाय सूर्यकोटि समप्रभ ।', 'निर्विघ्नं कुरु मे देव सर्वकार्येषु सर्वदा ॥'],
    salutation: '॥ श्री गणेशाय नमः ॥',
    transliteration: [
      'Vakratunda Mahakaya, Suryakoti Samaprabha',
      'Nirvighnam Kuru Me Deva, Sarva-Karyeshu Sarvada',
    ],
    scrollCue: 'Scroll',
  },
  dwarka: {
    blessing: '॥ श्री कृष्णं वन्दे जगद्गुरुम् ॥',
    blessingEn: 'With the blessings of Shri Krishna',
    names: 'Jainam & Toshita',
    namesSub: 'are getting married',
    date: '18 May 2027',
    place: 'Austin, Texas',
    flag: 'J ✦ T',
  },
  later: {
    placeholder: 'Venue & RSVP — coming soon',
  },
  credits: {
    text: '3D murtis by Vijay Saini (Sketchfab), CC BY 4.0',
    links: [
      {
        label: 'Lord Ganesha',
        href: 'https://sketchfab.com/3d-models/lord-ganesha-hindu-deity-04-brass-statue-ee971f85860142cf93cf18765d4be3f0',
      },
      {
        label: 'Radha Krishna',
        href: 'https://sketchfab.com/3d-models/radha-krishna-01-51cfb9271adc4d3b856bfe4957595544',
      },
    ],
  },
} as const

// ── Assets ───────────────────────────────────────────────────────────────────
export const assets = {
  models: {
    ganesha: asset('models/ganesha.glb'),
    radhaKrishna: asset('models/radha-krishna.glb'),
  },
  audio: {
    bell: asset('audio/bell.mp3'),
    flute: asset('audio/flute.mp3'),
  },
  /** Optional HDRI. If missing, a drei preset is used instead. */
  hdri: asset('hdr/night.hdr'),
} as const

// ── Renderer / performance ───────────────────────────────────────────────────
export const render = {
  dprMax: 1.5,
  dprMin: 0.75,
  exposure: 1.0,
  fogNear: 8,
  fogFar: 60,
} as const

// ── Timings (seconds) ────────────────────────────────────────────────────────
export const timings = {
  bellSwing: 2.4,
  doorsOpenDelay: 0.35,
  doorsOpen: 2.6,
  fluteFadeIn: 3,
  ganeshGlide: 7,
  shlokaLineStagger: 1.4,
  scrollCueDelay: 1.2,
} as const

// ── Camera keyframes ─────────────────────────────────────────────────────────
// Filled in properly in steps 4–5. Each keyframe = camera position + look-at target.
export type CamKey = { pos: Vec3; target: Vec3; fov?: number }

export const camera = {
  fov: 45,
  start: { pos: [0, 1.6, 8], target: [0, 1.4, 0] } as CamKey,
} as const

// ── Feature flags for later parts (venue / RSVP / personalised links) ────────
export const features = {
  venueAndRsvp: false,
  /** Apps Script web-app URL. Used for both guest lookup (?g=) and RSVP POST. */
  appsScriptUrl: '',
} as const
