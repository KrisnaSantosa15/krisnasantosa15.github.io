import fs from 'node:fs'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

const mediapipe = JSON.parse(fs.readFileSync(new URL('./node_modules/@mediapipe/tasks-vision/package.json', import.meta.url))).version

// `base: '/'` is correct for a GitHub Pages user site, which serves from the domain root.
export default defineConfig({
  plugins: [react()],
  base: '/',
  define: { __MEDIAPIPE_VERSION__: JSON.stringify(mediapipe) },
})
