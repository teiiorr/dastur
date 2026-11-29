import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  base: './',
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: 'auto',
      manifest: {
        name: 'Ташриф',
        short_name: 'Ташриф',
        description: 'Ташриф дастури',
        lang: 'uz',
        start_url: './',
        scope: './',
        display: 'standalone',
        background_color: '#0D0A0A',
        theme_color: '#0D0A0A',
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,woff2,webp,png,svg,txt}'],
        globIgnores: ['**/people/**', '**/data/**'],
        navigateFallback: null,
        runtimeCaching: [
          {
            urlPattern: ({ url }) => url.pathname.endsWith('/data/vault.json'),
            handler: 'NetworkFirst',
            options: { cacheName: 'vault', networkTimeoutSeconds: 5 },
          },
          {
            urlPattern: ({ url }) => url.pathname.includes('/people/'),
            handler: 'StaleWhileRevalidate',
            options: { cacheName: 'people', cacheableResponse: { statuses: [200] } },
          },
        ],
      },
    }),
  ],
  server: { host: true, proxy: { '/api': { target: 'https://dastur-online.vercel.app', changeOrigin: true } } },
  test: { environment: 'node' },
});
