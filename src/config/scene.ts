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
    /** button on the gate screen that skips straight to the Save the Date card */
    skip: 'Go directly to Save the Date',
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
    /** Shown in front of Radha-Krishna. */
    shloka: ['वसुदेवसुतं देवं कंसचाणूरमर्दनम् ।', 'देवकीपरमानन्दं कृष्णं वन्दे जगद्गुरुम् ॥'],
    transliteration: [
      'Vasudeva-sutam Devam, Kamsa-Chanura-Mardanam',
      'Devaki-Paramanandam, Krishnam Vande Jagadgurum',
    ],
    blessingEn: 'With the blessings of Shri Krishna',
    names: 'Toshita & Jainam',
    namesSub: 'are getting married',
    date: '18 May 2027',
    place: 'Austin, Texas',
    flag: 'T ✦ J',
  },
  later: {
    placeholder: 'Venue & RSVP — coming soon',
  },
  credits: {
    text: '3D murtis by Vijay Saini (Sketchfab), CC BY 4.0',
    /** Add the peacock model credits here once you have their Sketchfab URLs/authors. */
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
    /** Optional: if these files are missing the scene falls back gracefully. */
    peacock: asset('models/peacock.glb'),
    peacockFeather: asset('models/peacock-feather.glb'),
    /** Optional: a mountain-range model placed around the horizon (replaces the generated hills). */
    mountains: asset('models/mountain-range.glb'),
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
  /** Fog per phase. Night needs it close and dark; a sunny morning only a soft distant haze. */
  fog: {
    gate: { near: 10, far: 55 },
    ganesh: { near: 6, far: 45 },
    dwarka: { near: 45, far: 320 },
  },
  fogMorning: {
    gate: { near: 120, far: 900 },
    ganesh: { near: 120, far: 900 },
    dwarka: { near: 140, far: 1000 },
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
  ganeshGlide: 8,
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
    murtiPos: [0, 1.1, -31.2] as Vec3, // on the lotus seat of the singhasan (floor 0.6 + 0.5)
    murtiHeight: 1.35,
    murtiRotY: 0,
  },
  dwarka: {
    templePos: [64, 0, -26] as Vec3,
    shoreX: 26,
    rkPos: [51.8, 2.5, -26] as Vec3,
    rkHeight: 1.7,
    rkRotY: -Math.PI / 2, // face −x, toward the arriving camera
    /** Peacocks standing either side of Radha-Krishna, angled toward the camera (model faces +z). */
    peacocks: [
      { pos: [51.85, 2.0, -27.45] as Vec3, height: 1.0, rotY: -1.25 },
      { pos: [51.85, 2.0, -24.55] as Vec3, height: 0.95, rotY: -1.9 },
      { pos: [50.1, 1.0, -28.6] as Vec3, height: 0.9, rotY: -0.95 },
      { pos: [50.2, 1.0, -23.2] as Vec3, height: 0.85, rotY: -2.3 },
    ],
  },
} as const

// ── What the site shows ──────────────────────────────────────────────────────
/**
 * true  → Save the Date only: the site ends at the Save the Date card (with the countdown and
 *         city), followed by a short footer. Our Story and the celebrations (Haldi, Mehendi,
 *         Wedding) are kept in the code but not shown or loaded.
 * false → the full invitation: Our Story and the celebrations follow the Save the Date card.
 */
export const SAVE_THE_DATE_ONLY = true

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
    { pos: [0, 2.0, -8], target: [0, 1.5, -30] }, // straight down the path, through the verandah
    { pos: [0, 1.85, -19], target: [0, 1.6, -31] },
    { pos: [0, 1.7, -27.2], target: [0, 1.68, -31.2] },
    { pos: [0, 1.8, -28.45], target: [0, 1.85, -31.2] },
  ] as CamKey[],
  /** Scene 2: scroll progress 0 → 1 travels along these. */
  scroll: [
    { pos: [0, 1.8, -28.45], target: [0, 1.85, -31.2] }, //     0.0 sanctum
    { pos: [0, 2.0, -24.2], target: [0, 1.8, -30] }, //          0.1 back out of the sanctum
    // 0.2–0.3 curve right in front of the temple steps and round the END of the verandah
    // colonnade (it ends at z ≈ −24.6), so the camera never cuts through its back wall
    { pos: [3.4, 2.4, -25.6], target: [20, 2.6, -26.5] }, //     0.2 turn right
    { pos: [16, 3.2, -26], target: [64, 6, -26] }, //            0.3 toward the sea · Dwarka emerging
    { pos: [31, 3.2, -25.5], target: [66, 16, -26] }, //         0.4 Dwarka risen
    { pos: [41, 3.4, -24.8], target: [51.8, 3.3, -26] }, //      0.5 approach Radha-Krishna
    { pos: [45.4, 3.5, -25.0], target: [51.8, 3.6, -26] }, //    0.6 Krishna · shloka
    { pos: [45.7, 3.55, -27.4], target: [51.8, 3.6, -26] }, //   0.7 slow arc around them
    { pos: [40, 26, 4], target: [14, 6, 62] }, //                0.8 rise up and over
    { pos: [14, 9, 104], target: [14, 4, 55] }, //               0.9 above the palace courtyard
    { pos: [14, 2.5, 86], target: [14, 3.6, 52] }, //            1.0 in the courtyard · family cards
  ] as CamKey[],
  scrollPages: 10,
  /** Handheld sway amplitude (metres) and speed. */
  sway: { amp: 0.035, speed: 0.6 },
} as const

/**
 * After the journey the page scrolls like a normal page; some sections are "chapters"
 * with their own 3D world. Each world sits far from the others and is only visible while
 * its chapter is on screen. Camera keyframes below are relative to the world's centre.
 */
export const worlds = {
  palace: [14, 0, 62] as Vec3, // part of the journey world
  story: [0, 0, -3000] as Vec3,
  haldi: [3000, 0, 0] as Vec3,
  mehendi: [-3000, 0, 0] as Vec3,
  wedding: [0, 0, 3000] as Vec3,
}

export type ChapterId = 'journey' | 'story' | 'haldi' | 'mehendi' | 'wedding'

export const chapters: Record<Exclude<ChapterId, 'journey'>, { cam: CamKey[]; daylight: [number, number][] }> = {
  /** daylight: [progress, 0 night … 1 day] pairs, interpolated */
  story: {
    cam: [
      { pos: [0, 9, 46], target: [0, 3, 0] },
      { pos: [0, 6, 34], target: [0, 2.5, 0] },
      { pos: [-6, 4.5, 22], target: [0, 2.2, 0] },
      { pos: [5, 3.8, 15], target: [0, 2.4, 0] },
      { pos: [0, 3.2, 11], target: [0, 2.6, 0] },
    ],
    daylight: [[0, 0.95], [0.2, 0.62], [0.42, 0.28], [0.6, 0.07], [1, 0]],
  },
  haldi: {
    cam: [
      { pos: [0, 5.5, 17], target: [0, 0.2, 0] },
      { pos: [-4, 4.4, 11.5], target: [0, 0.1, -0.5] },
      { pos: [3.5, 3.6, 9], target: [0, 0, -0.5] },
    ],
    daylight: [[0, 1], [1, 1]],
  },
  mehendi: {
    cam: [
      { pos: [0, 5.5, 17], target: [0, 0.4, 0] },
      { pos: [4, 4.4, 11.5], target: [0, 0.3, -0.8] },
      { pos: [-3.5, 3.8, 9.5], target: [0, 0.3, -1] },
    ],
    daylight: [[0, 1], [1, 0.95]],
  },
  wedding: {
    cam: [
      { pos: [0, 6, 34], target: [0, 4, 0] },
      { pos: [-7, 4.2, 24], target: [0, 4, 0] },
      { pos: [5, 3.6, 17], target: [0, 4.2, 0] },
      { pos: [0, 3.2, 14], target: [0, 4.6, -4] },
    ],
    daylight: [[0, 0.55], [0.35, 0.2], [0.6, 0], [1, 0]],
  },
}

/** Scroll ranges (0–1) for the Dwarka overlays. */
export const sections = {
  krishna: [0.55, 0.75],
  /** leaves start drifting down around Radha-Krishna here */
  leaves: [0.48, 0.6],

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
  range: [0.2, 0.4] as [number, number],
  /** how deep it starts (metres below the surface) */
  depth: 44,
} as const

// ── Sky / time of day ────────────────────────────────────────────────────────
/**
 * 'morning'     → bright, sunny morning for the whole journey (default)
 * 'nightToDawn' → night at the gate and with Ganesha, turning to sunrise over Dwarka
 */
export const SKY_MODE: 'morning' | 'nightToDawn' = 'morning'

const palettes = {
  /** warm sunrise at the end of the nightToDawn journey */
  sunrise: {
    skyTop: '#3b4f96',
    horizon: '#ffb07a',
    fog: '#9c7183',
    hemiSky: '#ffd9b8',
    hemiGround: '#4a3324',
    hemi: 0.95,
    water: '#1c2a4a',
    sunGlow: '#ffd59a',
    horizonWarmth: 1,
    sunIntensity: 2.4,
    sunElev: 0.13,
    bloomThreshold: 0.82,
    ground: '#6b6158',
    mountains: { far: ['#20253a', '#4b5675'], mid: ['#151f1c', '#2f4235'], near: ['#121a14', '#263a28'], headland: ['#18241f', '#3d5547'] },
  },
  /** clear, bright morning */
  morning: {
    skyTop: '#3a7fd0',
    horizon: '#d4e6f3',
    fog: '#cddbe6',
    hemiSky: '#dcecff',
    hemiGround: '#8d7350',
    hemi: 1.15,
    water: '#1a5a78',
    sunGlow: '#fff3d6',
    horizonWarmth: 0.25,
    sunIntensity: 3.4,
    sunElev: 0.42,
    bloomThreshold: 1.15,
    ground: '#7f8a5c',
    mountains: { far: ['#7f93ae', '#aebdd0'], mid: ['#4f6e4a', '#86a175'], near: ['#3f5e37', '#6f9255'], headland: ['#4a6b44', '#8aa67a'] },
  },
} as const

export const dawn = {
  mode: SKY_MODE,
  /** nightToDawn only: scroll range (0–1) over which night turns to sunrise */
  range: [0.3, 0.92] as [number, number],
  night: {
    skyTop: '#0a0920',
    horizon: '#1d1b4f',
    fog: '#0a0920',
    hemiSky: '#26306b',
    hemiGround: '#1a0f08',
    hemi: 0.35,
  },
  /** the palette the sky ends on (the whole journey in 'morning' mode) */
  day: SKY_MODE === 'morning' ? palettes.morning : palettes.sunrise,
  sun: {
    color: SKY_MODE === 'morning' ? '#fff0d8' : '#ffc27e',
    /** sun direction (east = +x, over the sea); y is set from the palette's elevation */
    dir: [1, 0, 0.42] as Vec3,
    elevStart: -0.04,
  },
} as const

// ── Landscape ────────────────────────────────────────────────────────────────
export const landscape = {
  /** centre the mountain arcs are drawn around */
  centre: [10, 0, -26] as Vec3,
  trees: 220,
  palms: 46,
  /**
   * Where copies of mountain-range.glb go (a square terrain tile). Each copy sits on a circle
   * around `around`: `angle` in degrees (0 = +x, the open sea; the sun rises at ~23°),
   * `radius` and `width` in metres. Each copy's borders are tapered so it slopes into the
   * water/ground instead of ending in a cliff. `flip` mirrors a copy and
   * `turn` spins it (degrees) so neighbours don't look identical.
   */
  mountainHeight: 1.8, // vertical exaggeration of the model
  mountainModels: [
    // right side of the bay (+z), running round toward the land
    { around: [64, 0, -26] as Vec3, angle: 52, radius: 340, width: 364, flip: false, turn: 0 },
    { around: [64, 0, -26] as Vec3, angle: 82, radius: 330, width: 390, flip: true, turn: 90 },
    { around: [64, 0, -26] as Vec3, angle: 112, radius: 340, width: 390, flip: false, turn: 180 },
    // left side of the bay (−z)
    { around: [64, 0, -26] as Vec3, angle: -12, radius: 360, width: 364, flip: true, turn: 270 },
    { around: [64, 0, -26] as Vec3, angle: -42, radius: 340, width: 390, flip: false, turn: 90 },
    { around: [64, 0, -26] as Vec3, angle: -72, radius: 330, width: 390, flip: true, turn: 0 },
    { around: [64, 0, -26] as Vec3, angle: -102, radius: 340, width: 390, flip: false, turn: 180 },
    // inland, behind the gate and the Ganesh shrine
    { around: [10, 0, -26] as Vec3, angle: 135, radius: 380, width: 416, flip: true, turn: 270 },
    { around: [10, 0, -26] as Vec3, angle: 165, radius: 390, width: 416, flip: false, turn: 0 },
    { around: [10, 0, -26] as Vec3, angle: 195, radius: 390, width: 416, flip: true, turn: 90 },
    { around: [10, 0, -26] as Vec3, angle: 225, radius: 380, width: 416, flip: false, turn: 180 },
  ],
} as const

// ── Feature flags for later parts (venue / RSVP / personalised links) ────────
export const features = {
  venueAndRsvp: false,
  /** Apps Script web-app URL. Used for both guest lookup (?g=) and RSVP POST. */
  appsScriptUrl: '',
} as const
