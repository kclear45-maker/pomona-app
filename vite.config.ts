import type { Plugin } from 'vite'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

/** スマホのブラウザが開発中の古いモジュールを使い続けないようにする */
const devCacheToken = '20261220b'

function devCacheBust(): Plugin {
  return {
    name: 'pomona-dev-cache-bust',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use((_req, res, next) => {
        const setHeader = res.setHeader.bind(res)
        res.setHeader = ((name: string, value: string | number | readonly string[]) => {
          if (String(name).toLowerCase() === 'cache-control') {
            return setHeader('Cache-Control', 'no-store, max-age=0')
          }
          return setHeader(name, value)
        }) as typeof res.setHeader

        next()
      })
    },
    transform(code, id) {
      const normalized = id.replaceAll('\\', '/')
      if (!normalized.includes('/src/') || normalized.includes('/node_modules/')) {
        return null
      }
      const next = code.replace(
        /from\s+(['"])(\.{1,2}\/[^'"]+?|\/src\/[^'"]+?)(?:\?[^'"]*)?\1/g,
        (_, quote: string, path: string) => `from ${quote}${path}?v=${devCacheToken}${quote}`,
      )
      return next === code ? null : { code: next, map: null }
    },
  }
}

export default defineConfig({
  plugins: [
    react(),
    devCacheBust(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon-32x32.png', 'apple-touch-icon.png'],
      manifest: {
        name: 'ぽもな',
        short_name: 'ぽもな',
        description: '日々の収支と資産を記録する家計簿',
        display: 'standalone',
        lang: 'ja',
        start_url: '/',
        theme_color: '#ffffff',
        background_color: '#ffffff',
        icons: [
          {
            src: 'pwa-192x192.png?v=20261231b',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: 'pwa-512x512.png?v=20261231b',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: 'pwa-192x192-maskable.png?v=20261231b',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'maskable',
          },
          {
            src: 'pwa-512x512-maskable.png?v=20261231b',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,ico,png,webp,svg,woff2}'],
        navigateFallback: 'index.html',
        maximumFileSizeToCacheInBytes: 6 * 1024 * 1024,
      },
      devOptions: {
        enabled: false,
      },
    }),
  ],
})
