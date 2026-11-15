#!/usr/bin/env bash
# ─────────────────────────────────────────────────────────────────────────────
# Shrinks the Sketchfab murtis (~2M triangles, ~130 MB) to mobile-friendly GLBs.
#
#   raw/models/ganesha.glb         →  public/models/ganesha.glb
#   raw/models/radha-krishna.glb   →  public/models/radha-krishna.glb
#
# Usage:   npm run optimize                       (every .glb in raw/models/)
#          npm run optimize -- ganesha            (just one)
#          TARGET_TRIS=250000 npm run optimize    (keep more detail)
#
# Steps (gltf-transform optimize):
#   dedup + weld     merge duplicate vertices so simplify can't tear seams
#   simplify         meshoptimizer → ~TARGET_TRIS triangles, error capped at
#                    SIMPLIFY_ERROR × model size so the silhouette/face survive
#   textures         resized to ≤ TEXTURE_SIZE px and re-encoded as WebP
#   meshopt          geometry compression (decoded in the browser by drei's useGLTF)
#   palette off      keeps the model's own brass materials untouched
# ─────────────────────────────────────────────────────────────────────────────
set -euo pipefail
cd "$(dirname "$0")/.."

TARGET_TRIS="${TARGET_TRIS:-150000}"
SIMPLIFY_ERROR="${SIMPLIFY_ERROR:-0.001}"
TEXTURE_SIZE="${TEXTURE_SIZE:-2048}"
RAW=raw/models
OUT=public/models
export NODE_OPTIONS="--max-old-space-size=8192"
mkdir -p "$OUT"

shopt -s nullglob
if [[ $# -gt 0 ]]; then files=(); for n in "$@"; do files+=("$RAW/${n%.glb}.glb"); done
else files=("$RAW"/*.glb); fi

if [[ ${#files[@]} -eq 0 ]]; then
  echo "No .glb files in $RAW/. Download the GLB (4k textures) from Sketchfab and save it as"
  echo "  $RAW/ganesha.glb  and  $RAW/radha-krishna.glb"
  exit 1
fi

for in in "${files[@]}"; do
  [[ -f "$in" ]] || { echo "Missing: $in"; exit 1; }
  name="$(basename "$in")"
  out="$OUT/$name"
  echo "━━ $name"
  node scripts/model-stats.mjs "$in"

  tris=$(node scripts/model-stats.mjs "$in" --tris)
  ratio=$(node -e "console.log(Math.min(1, $TARGET_TRIS / Math.max(1, $tris)).toFixed(4))")
  echo "    → simplify ratio $ratio (target ${TARGET_TRIS} tris)"

  # Older Sketchfab exports use the spec-gloss material extension, which three.js ignores
  # (textures go missing). Convert to standard metal-rough first; a no-op for other models.
  tmp="$(mktemp -t mr-XXXXXX).glb"
  npx --no-install gltf-transform metalrough "$in" "$tmp" >/dev/null 2>&1 || cp "$in" "$tmp"

  npx --no-install gltf-transform optimize "$tmp" "$out" \
    --compress meshopt \
    --simplify-ratio "$ratio" \
    --simplify-error "$SIMPLIFY_ERROR" \
    --texture-compress webp \
    --texture-size "$TEXTURE_SIZE" \
    --palette false \
    --instance false

  rm -f "$tmp"
  echo "  result:"
  node scripts/model-stats.mjs "$out"
  size=$(stat -c%s "$out" 2>/dev/null || stat -f%z "$out")
  if (( size > 5000000 )); then
    echo "  ⚠  over 5 MB — try TARGET_TRIS=100000 or TEXTURE_SIZE=1024"
  fi
done
echo "Done. Check them side by side at http://localhost:5173/#/compare (npm run dev)."
