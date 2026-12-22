import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

// Build demo tidak memakai Supabase sama sekali, lihat src/demo.
const DEMO = process.env.VITE_DEMO === '1'
const NAMA = DEMO ? "Ticket'in Demo" : "Ticket'in"

export default defineConfig({
  define: { __DEMO__: JSON.stringify(DEMO) },
  plugins: [
    react(),
    VitePWA({
      registerType: 'prompt',
      // Pendaftarannya ditulis sendiri di src/app/versi.js, supaya tab lain tidak ikut dimuat ulang.
      injectRegister: false,
      manifest: {
        id: '/',
        name: NAMA,
        short_name: NAMA,
        description: 'Catatan tiket pribadi untuk kerjaan IT support.',
        lang: 'id',
        start_url: '/',
        scope: '/',
        display: 'standalone',
        theme_color: '#2B41DD',
        background_color: '#2B41DD',
        icons: [
          { src: '/ikon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: '/ikon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: '/ikon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      includeAssets: ['ikon-180.png'],
      workbox: {
        // Hanya file app. Data dan foto tiket disimpan di IndexedDB, bukan di cache ini.
        globPatterns: ['**/*.{js,css,html,woff2}'],
        navigateFallback: '/index.html',
        cleanupOutdatedCaches: true,
      },
    }),
  ],
})
