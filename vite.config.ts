/// <reference types="vitest/config" />
import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  if (mode === 'production') {
    const missing = (['VITE_API_BASE', 'VITE_API_BASE_URL'] as const).filter(
      (key) => !String(env[key] ?? '').trim(),
    )
    if (missing.length > 0) {
      throw new Error(
        `Production build requires ${missing.join(', ')} (pass as Docker build-args or env).`,
      )
    }
    const mapStyle = String(env.VITE_MAP_STYLE_URL ?? '').trim()
    const allowDefaultTiles =
      String(env.VITE_ALLOW_DEFAULT_MAP_TILES ?? '').toLowerCase() === 'true'
    if (!mapStyle && !allowDefaultTiles) {
      throw new Error(
        'Production build requires VITE_MAP_STYLE_URL (commercial/self-hosted tiles), or set VITE_ALLOW_DEFAULT_MAP_TILES=true to keep OpenFreeMap (break-glass).',
      )
    }
  }

  return {
    plugins: [
      react(),
      VitePWA({
        strategies: 'injectManifest',
        srcDir: 'src',
        filename: 'sw.ts',
        registerType: 'autoUpdate',
        injectRegister: false,
        includeAssets: ['favicon.svg', 'favicon.png', 'ostoul-logo.png', 'pwa-192.png', 'pwa-512.png'],
        manifest: {
          name: 'Ostoul Fleet Control',
          short_name: 'Ostoul',
          description: 'Fleet ops for managers and drivers',
          theme_color: '#141419',
          background_color: '#FFF6EE',
          display: 'standalone',
          start_url: '/',
          scope: '/',
          lang: 'en',
          icons: [
            {
              src: '/pwa-192.png',
              sizes: '192x192',
              type: 'image/png',
            },
            {
              src: '/pwa-512.png',
              sizes: '512x512',
              type: 'image/png',
            },
            {
              src: '/pwa-512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'maskable',
            },
          ],
        },
        injectManifest: {
          globPatterns: ['**/*.{js,css,html,ico,svg,woff2,json,png}'],
          maximumFileSizeToCacheInBytes: 4 * 1024 * 1024,
        },
        devOptions: {
          enabled: false,
        },
      }),
    ],
    optimizeDeps: {
      include: ['@event-calendar/core', 'svelte'],
    },
    test: {
      environment: 'happy-dom',
      include: ['src/**/*.test.ts', 'src/**/*.test.tsx'],
    },
    server: {
      port: 5173,
      proxy: {
        '/api': {
          target: 'http://localhost:8080',
          changeOrigin: true,
          ws: true,
        },
        '/health': {
          target: 'http://localhost:8080',
          changeOrigin: true,
        },
        '/ready': {
          target: 'http://localhost:8080',
          changeOrigin: true,
        },
      },
    },
  }
})
