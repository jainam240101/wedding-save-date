// Prints triangle count, texture sizes and file size of a .glb.
// Usage: node scripts/model-stats.mjs <file.glb> [--tris]
import { NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS } from '@gltf-transform/extensions'
import { MeshoptDecoder } from 'meshoptimizer'
import { statSync } from 'node:fs'

const [file, flag] = process.argv.slice(2)
await MeshoptDecoder.ready
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder })
const doc = await io.read(file)
const root = doc.getRoot()

let tris = 0
for (const mesh of root.listMeshes())
  for (const prim of mesh.listPrimitives()) {
    if (prim.getMode() !== 4) continue // TRIANGLES only
    const idx = prim.getIndices()
    tris += (idx ? idx.getCount() : prim.getAttribute('POSITION').getCount()) / 3
  }

if (flag === '--tris') {
  console.log(Math.round(tris))
} else {
  const mb = (statSync(file).size / 1e6).toFixed(1)
  const tex = root.listTextures().map((t) => {
    const s = t.getSize()
    return `${s ? s.join('×') : '?'} ${t.getMimeType().replace('image/', '')}`
  })
  console.log(`  ${file}`)
  console.log(`    ${mb} MB · ${Math.round(tris).toLocaleString()} triangles · ${root.listMaterials().length} materials`)
  console.log(`    textures: ${tex.join(', ') || 'none'}`)
}
