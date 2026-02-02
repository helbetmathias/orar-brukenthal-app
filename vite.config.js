import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      // I added your specific favicon files here so they get cached too
      includeAssets: ['favicon.ico', 'apple-touch-icon.png', 'favicon-16x16.png', 'favicon-32x32.png'],
      manifest: {
        name: 'Orar Brukenthal',
        short_name: 'Orar',
        description: 'Orar Digital Brukenthal',
        theme_color: '#020617',
        background_color: '#020617',
        display: 'standalone',
        scope: '/',
        start_url: '/',
        orientation: 'portrait',
        icons: [
          {
            src: '/android-chrome-192x192.png', // Matched your file name
            sizes: '192x192',
            type: 'image/png'
          },
          {
            src: '/android-chrome-512x512.png', // Matched your file name
            sizes: '512x512',
            type: 'image/png'
          },
          {
            src: '/maskable-icon.png', // <--- YOUR NEW SOLID ICON
            sizes: '512x512', // Ensure the file is actually 512x512
            type: 'image/png',
            purpose: 'maskable'
          }
        ]
      },
      workbox: {
        runtimeCaching: [
          {
            urlPattern: ({ url }) => url.href.includes('timetable.json'),
            handler: 'NetworkFirst',
            options: {
              cacheName: 'timetable-data',
              expiration: {
                maxEntries: 1,
                maxAgeSeconds: 60 * 60 * 24 * 30 // 30 Days
              },
              networkTimeoutSeconds: 3
            }
          }
        ]
      }
    })
  ],
})
