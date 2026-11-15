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
  exposure: 1.05,
  bloom: { intensity: 0.9, threshold: 0.82, smoothing: 0.25 },
  vignette: 0.55,
  /** Fog per phase: near/far lerp as the camera moves between scenes. */
  fog: {
    gate: { near: 10, far: 55 },
    ganesh: { near: 6, far: 45 },
    dwarka: { near: 45, far: 320 },
  },
} as const

// ── Timings (seconds) ────────────────────────────────────────────────────────
export const timings = {
  bellSwing: 3.2,
  bellDamping: 1.1, // larger = longer ring
  doorsOpenDelay: 0.45,
  doorsOpen: 2.8,
  fluteFadeIn: 3,
  fluteVolume: 0.55,
  bellVolume: 0.9,
  ganeshGlide: 7.5,
  shlokaStart: 0.4, // after the glide ends
  shlokaLineStagger: 1.6,
  scrollCueDelay: 4.2, // after the glide ends
} as const

// ── World layout (metres-ish) ────────────────────────────────────────────────
// Gate at z = 0, facing +z. Behind it a diya path runs to the Ganesh shrine (−z).
// "Turn right" = +x, toward the sea, where Dwarka rises out of the water.
export const world = {
  gate: {
    doorWidth: 1.5,
    doorHeight: 3.4,
    bellPos: [0, 3.05, 0.55] as Vec3,
    wallHalfWidth: 14,
  },
  ganesh: {
    shrineZ: -30,
    murtiPos: [0, 0.95, -31.2] as Vec3,
    murtiHeight: 1.35,
    murtiRotY: 0,
  },
  dwarka: {
    templePos: [64, 0, -26] as Vec3,
    shoreX: 26,
    rkPos: [51.8, 2.5, -26] as Vec3,
    rkHeight: 1.7,
    rkRotY: -Math.PI / 2, // face −x, toward the arriving camera
  },
} as const

// ── Camera keyframes ─────────────────────────────────────────────────────────
export type CamKey = { pos: Vec3; target: Vec3 }

export const camera = {
  fovLandscape: 45,
  fovPortrait: 58,
  /** Gate: camera backs off until the gate (this wide) fits the screen. */
  gate: { y: 1.85, targetY: 2.05, fitWidth: 3.9, minDist: 5.6 },
  /** Scene 1: automatic glide from the gate into the sanctum. */
  intro: [
    { pos: [0, 1.85, 6], target: [0, 2.05, 0] },
    { pos: [0, 1.8, 1.2], target: [0, 1.7, -10] },
    { pos: [0.3, 1.9, -10], target: [0, 1.6, -30] },
    { pos: [-0.2, 1.8, -23], target: [0, 1.6, -31] },
    { pos: [0, 1.7, -27.2], target: [0, 1.68, -31.2] },
    { pos: [0, 1.66, -29.0], target: [0, 1.7, -31.2] },
  ] as CamKey[],
  /** Scene 2: scroll progress 0 → 1 travels along these. */
  scroll: [
    { pos: [0, 1.66, -29.0], target: [0, 1.7, -31.2] }, //  0.00 sanctum
    { pos: [0, 2.0, -23.0], target: [0, 1.8, -30] }, //     0.11 back out
    { pos: [1.5, 2.3, -22.5], target: [20, 2.6, -24] }, //  0.22 turn right
    { pos: [16, 3.2, -24], target: [64, 6, -26] }, //       0.33 toward the sea · Dwarka emerging
    { pos: [31, 3.2, -25.5], target: [66, 16, -26] }, //    0.44 Dwarka rises · blessing
    { pos: [45, 13, -17], target: [68, 28, -26] }, //       0.56 climbing
    { pos: [61, 37.5, -17], target: [70.5, 39.6, -26] }, // 0.67 the flag · names
    { pos: [46.5, 3.6, -23.8], target: [51.8, 3.4, -26] }, // 0.78 Radha-Krishna
    { pos: [35, 5, -31], target: [64, 15, -26] }, //        0.89 pull back · date
    { pos: [27, 6, -33], target: [64, 17, -26] }, //        1.00 end
  ] as CamKey[],
  scrollPages: 7,
  /** Handheld sway amplitude (metres) and speed. */
  sway: { amp: 0.035, speed: 0.6 },
} as const

/** Scroll ranges (0–1) for the Dwarka overlays. */
export const sections = {
  blessing: [0.34, 0.5],
  names: [0.58, 0.72],
  date: [0.84, 1.01],
  flagUnfurl: [0.52, 0.66],
  end: [0.96, 1.01],
} as const

// ── Lights ───────────────────────────────────────────────────────────────────
export const lights = {
  moon: { color: '#9fb4ff', intensity: 0.55, pos: [-40, 60, 30] as Vec3 },
  hemi: { sky: '#26306b', ground: '#1a0f08', intensity: 0.35 },
  gateSpill: { color: '#ffb347', intensity: 40 },
  sanctum: { color: '#ff9a3c', intensity: 9 },
  templeUplight: { color: '#ffcf9e', intensity: 1100 },
  rkLight: { color: '#ffae5c', intensity: 14 },
} as const

// ── Brass look applied to the murtis (the GLBs ship as matte) ────────────────
export const brass = {
  tint: '#ffffff',
  metalness: 0,
  roughness: 1,
  envMapIntensity: 1.7,
} as const

// ── Dwarka rising from the sea ───────────────────────────────────────────────
export const rise = {
  /** scroll range (0–1) over which the temple emerges */
  range: [0.24, 0.47] as [number, number],
  /** how deep it starts (metres below the surface) */
  depth: 44,
} as const

// ── Night → dawn as you travel to Dwarka ─────────────────────────────────────
export const dawn = {
  /** scroll range (0–1) over which the sky turns from night to sunrise */
  range: [0.3, 0.86] as [number, number],
  night: {
    skyTop: '#0a0920',
    horizon: '#1d1b4f',
    fog: '#0a0920',
    hemiSky: '#26306b',
    hemiGround: '#1a0f08',
    hemi: 0.35,
  },
  day: {
    skyTop: '#3b4f96',
    horizon: '#ffb07a',
    fog: '#9c7183',
    hemiSky: '#ffd9b8',
    hemiGround: '#4a3324',
    hemi: 0.95,
  },
  sun: {
    color: '#ffc27e',
    intensity: 2.4,
    /** sun direction (east = +x, over the sea); y is elevation, animated from start → end */
    dir: [1, 0, 0.42] as Vec3,
    elevStart: -0.04,
    elevEnd: 0.13,
  },
} as const

// ── Landscape ────────────────────────────────────────────────────────────────
export const landscape = {
  /** centre the mountain arcs are drawn around */
  centre: [10, 0, -26] as Vec3,
  trees: 220,
  palms: 46,
} as const

// ── Feature flags for later parts (venue / RSVP / personalised links) ────────
export const features = {
  venueAndRsvp: false,
  /** Apps Script web-app URL. Used for both guest lookup (?g=) and RSVP POST. */
  appsScriptUrl: '',
} as const
