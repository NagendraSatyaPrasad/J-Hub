import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

// https://vite.dev/config/
export default defineConfig({
  base: '/J-Hub/',
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      manifest: {
        name: 'J-Hub',
        short_name: 'J-Hub',
        description: 'A privacy-first personal music player that streams from your own Drive folder and caches songs for offline playback.',
        theme_color: '#6750a4',
        background_color: '#141218',
        display: 'standalone',
        start_url: '/J-Hub/',
        scope: '/J-Hub/',
        icons: [
          {
            src: '/J-Hub/favicon.svg',
            sizes: 'any',
            type: 'image/svg+xml',
          },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,ico}'],
        navigateFallbackDenylist: [/^\/api/],
      },
    }),
  ],
})
