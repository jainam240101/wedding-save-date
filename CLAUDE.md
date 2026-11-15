# Jainam & Toshita — 3D Save-the-Date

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
- Deploys are **manual**: Actions tab → "Deploy to GitHub Pages" → Run workflow (pushes do not deploy).
- One-time: repo Settings → Pages → Source: **GitHub Actions**.
- The workflow sets `VITE_BASE=/<repo-name>/` automatically (or `/` for a `<user>.github.io` repo).

## Structure
- `src/config/scene.ts` — all tunables
- `src/scenes/` — Gate, GaneshTemple, Dwarka
- `src/components/` — Murti, Diya, Flag, Water, Petals, Overlay
- `src/audio/sound.ts` — Howler wrapper + mute state
- `src/lib/guest.ts` — `?g=<code>` stub for personalised links (later part)
- Dev-only routes use the hash, e.g. `#/compare` (step 3)
