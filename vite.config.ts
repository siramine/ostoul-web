/// <reference types="vitest/config" />
import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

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
    plugins: [react()],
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
