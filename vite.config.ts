import react from '@vitejs/plugin-react'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'

// GitHub Pages serves project sites from /<repo-name>/.
// The deploy workflow sets VITE_BASE from the repo name, so nothing is hard-coded here.
// Locally (npm run dev / preview) the base is '/'.
const base = process.env.VITE_BASE ?? '/'

export default defineConfig(({ command }) => ({
  base,
  plugins: [react()],
  resolve: {
    // leva is a dev-only tuning panel. In production builds it is swapped for a
    // tiny stub that just returns the default values from src/config/scene.ts.
    alias: (command === 'build'
      ? { leva: fileURLToPath(new URL('./src/dev/leva-stub.ts', import.meta.url)) }
      : {}) as Record<string, string>,
  },
  build: {
    target: 'es2020',
    chunkSizeWarningLimit: 1600,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules/three/')) return 'three'
          if (id.includes('@react-three') || id.includes('postprocessing')) return 'r3f'
        },
      },
    },
  },
}))
