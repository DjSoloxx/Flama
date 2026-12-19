import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

// El repositorio es DjSoloxx/Flama → GitHub Pages sirve en /Flama/ (distingue mayúsculas).
export default defineConfig({
  base: '/Flama/',
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      manifest: false, // usamos public/manifest.webmanifest
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,woff2,webmanifest}'],
        navigateFallback: 'index.html',
        navigateFallbackDenylist: [/^\/Flama\/acorde\//], // Acorde es otra app en una subcarpeta
      },
    }),
  ],
  build: { chunkSizeWarningLimit: 1200 },
})
