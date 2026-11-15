/**
 * Per-frame animation values written by GSAP / the camera rig and read in useFrame.
 * Kept out of React state on purpose: no re-renders at 60 fps.
 */
export const anim = {
  /** 0 closed → 1 fully open */
  doors: 0,
  /** 0 → 1 warm light behind the doors */
  spill: 0,
  /** 0 → 1 along the intro glide */
  intro: 0,
  /** raw Dwarka scroll progress 0 → 1 (from the scroll layer) */
  scrollTarget: 0,
  /** damped Dwarka scroll progress 0 → 1 (what the camera uses) */
  scroll: 0,
  /** 0 submerged → 1 Dwarka fully risen */
  rise: 0,
  /** 0 night → 1 sunrise / daylight */
  dawn: 0,
  /** which 3D world is on screen once the page is scrolling (see `chapters` in scene.ts) */
  chapter: 'journey' as import('../config/scene').ChapterId,
  /** 0 → 1 through the current chapter's section (raw / damped) */
  chapterTarget: 0,
  chapterP: 0,
  /** performance.now() when a petal shower was triggered (scratch card reveal) */
  petalsAt: -1e9,
}

if (import.meta.env.DEV) (window as unknown as { __anim: typeof anim }).__anim = anim
