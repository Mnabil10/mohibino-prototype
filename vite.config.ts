/// <reference types="vitest/config" />
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

// GitHub Pages serves the site from https://<owner>.github.io/mohibino-prototype/
// A review preview can be built for another path with BASE_PATH=/mohibino-prototype-preview/
export default defineConfig({
  base: process.env.BASE_PATH ?? '/mohibino-prototype/',
  plugins: [react(), tailwindcss()],
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/test/setup.ts'],
    css: false,
  },
})
