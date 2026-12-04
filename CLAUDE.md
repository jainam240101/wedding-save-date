# Toshita & Jainam — 3D Save-the-Date

Vite + React + TypeScript + three.js (@react-three/fiber, drei, postprocessing), GSAP, Framer Motion, Howler.

## Run
- `npm install`
- `npm run dev` → http://localhost:5173 (add `--host` to open it on your phone over Wi-Fi)
- `npm run build && npm run preview` → production build locally (leva panel is stripped)

## Tune
- **Every tunable lives in `src/config/scene.ts`**: colours, copy, timings, camera keyframes, asset paths.
- In dev, the **leva** panel (top-right, collapsed) exposes the important values live.
  When you like a value, copy it back into `scene.ts`.
- leva never ships: `vite.config.ts` aliases `leva` → `src/dev/leva-stub.ts` for `vite build`,
  which returns the default values from each `useControls` schema.

## Assets (supplied by you, not committed)
- `raw/models/ganesha.glb`, `raw/models/radha-krishna.glb` — Sketchfab GLB downloads (4k textures). Git-ignored, outside `public/`.
  `npm run optimize` → `public/models/*.glb` (~150k tris, ≤2048 WebP textures, meshopt). Tune with `TARGET_TRIS=…`, `TEXTURE_SIZE=…`, `SIMPLIFY_ERROR=…`.
  `npm run model-stats -- <file.glb>` prints triangles / textures / size.
- `public/audio/bell.mp3`, `public/audio/flute.mp3` — missing files fall back to silence.
- `public/hdr/night.hdr` — optional; a drei preset is used otherwise.
- Always reference public files through `asset()` from `scene.ts` so the GitHub Pages base path is applied.

## Deploy
- **Vercel** (the repo is private, so GitHub Pages isn't free): the project is imported from GitHub;
  `vercel.json` sets Vite, `npm run build` → `dist`, and cache headers. Every push to `main` deploys
  production; other branches get preview links. Env var `VITE_SHEET_API_URL` lives in Vercel →
  Settings → Environment Variables (redeploy after changing it). `VITE_BASE` is unset → `/`.
- The GitHub Pages workflow (`.github/workflows/deploy.yml`, manual only) is kept for a public repo; it sets
  `VITE_BASE=/<repo-name>/` and needs Settings → Pages → Source: **GitHub Actions**.

## Structure
- `src/config/scene.ts` — all tunables
- `src/scenes/` — Gate, GaneshTemple, Dwarka
- `src/components/` — Murti, Diya, Flag, Water, Petals, Overlay
- `src/audio/sound.ts` — Howler wrapper + mute state
- `src/components/CameraRig.tsx` — camera for every phase + `Director` (GSAP: bell → doors → glide)
- `src/components/ScrollArea.tsx` — native scroll layer; scroll drives the camera (locked until the intro ends)
- `src/state/store.ts` (zustand: phase loading→gate→opening→ganesh→dwarka) · `src/state/anim.ts` (per-frame values)
- Dev-only routes use the hash: `#/murti` shows the murtis + peacock models with the brass sliders
- Time of day: `SKY_MODE` in `scene.ts` — `'morning'` (bright, default) or `'nightToDawn'`
- Optional models (`peacock.glb`, `peacock-feather.glb`) load only if present (`OptionalModel`)

## Personal invites + RSVP (Google Sheet)
- Guest links `?g=<code>` (or `#g=`) → `src/guest/useGuest.ts` looks the guest up at page load (parallel with
  the 3D, 5 s timeout, sessionStorage cache; failures fall back to generic silently).
- Greeting on the gate (`Overlay.tsx`), personal line on the revealed date card (`ScratchCard.tsx`),
  RSVP section after the date (`src/guest/RsvpSection.tsx`, copy `rsvpCopy` in `content.ts`).
- Backend: `apps-script/Code.gs` (Apps Script web app bound to the sheet). Setup: `docs/SHEET_SETUP.md`.
  URL in `VITE_SHEET_API_URL` (`.env.local`; GitHub Actions variable for deploys).
- Mock mode (`src/data/mockGuests.json`) in `npm run dev` without the URL, or with `?mock=1`.
  Mock codes: `aniket`, `priya-rahul`, `neha-karan-ria`, `meera-dev` (already RSVP'd); `&closed=1`, `&mockfail=1`.
- `npm test`: `formatNames` + `Code.gs` (run against a fake spreadsheet).

## Flow
**`SAVE_THE_DATE_ONLY` in `scene.ts` (currently `true`)**: the site ends at the Save the Date card
(+ a short footer with the credits); Our Story and the celebrations stay in the code but are neither
shown nor loaded. Set it to `false` for the full invitation flow below.

Loading → Gate (tap rings the bell; a "Go directly to Save the Date" button skips everything up to
the scratch card: `skipToDate` in `Overlay.tsx`, `jumpTo` in the store) → doors open + flute → glide through the verandah (lotus ponds,
flower beds, colonnades) into the Ganesh sanctum (singhasan) → shloka → scroll unlocks → Dwarka rises
from the sea → Radha-Krishna + shloka → up and over into the palace courtyard → **page sections**:
family cards → Save the Date scratch card; scratching it bursts confetti + petals and opens the same
card to show the countdown, calendar buttons and location (one screen); the page ends there until
the card is scratched (`dateRevealed` in the store) →
Our Story (3D) → Celebrations: Haldi, Mehendi, Wedding (3D) → footer with credits.

- Journey camera stops: `camera.scroll` in `scene.ts`; Krishna text range: `sections`.
- Page copy (names, parents, dates, story captions, functions): `src/config/content.ts`.
- Page sections: `src/components/PageSections.tsx` (+ `ScratchCard`, which holds `CountdownBody` and the location, `Confetti`).
- 3D chapters: sections with `data-chapter` switch the world behind them (`ScrollArea` →
  `anim.chapter/chapterP`). Worlds: `src/scenes/Worlds.tsx` (Story, Haldi, Mehendi, Wedding),
  positions/cameras/time-of-day in `worlds` + `chapters` in `scene.ts`. Each chapter is preceded by
  an opaque `.band` so the world switch happens off screen. `<Chapter ids>` hides inactive worlds.
- Shared pieces (palace, chhatri, mandap, sacred fire, fireworks, figures): `src/components/Architecture.tsx`.
- Murti decorations: Ganesha `src/components/Singhasan.tsx`, Radha-Krishna `src/components/KrishnaShringar.tsx`.
- Our Story light effects (door light beams, orbs, spark trails, glowing paths): `src/scenes/StoryLights.tsx`;
  the whole sequence (lights travel → meet → become the couple → mandap → fire + fireworks → 3 rounds) is the
  `STORY` timeline in `Worlds.tsx`, as fractions of the chapter scroll. `SacredFire` takes `ignite` (0…1).
- In dev, `window.__anim`, `window.__store` and `window.__scene` expose live state for debugging.
