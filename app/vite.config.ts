import path from 'node:path'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { rmSync } from 'node:fs'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    // public/fixtures holds private sample photos (git-ignored); they are for dev wireframes only and must never ship.
    { name: 'drop-fixtures', apply: 'build', closeBundle() { rmSync(path.resolve(import.meta.dirname, 'dist/fixtures'), { recursive: true, force: true }) } },
  ],
  resolve: { alias: { '@': path.resolve(import.meta.dirname, 'src') } },
  test: { environment: 'jsdom' },
})
