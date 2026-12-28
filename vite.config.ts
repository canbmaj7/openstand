import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'
import pkg from './package.json' with { type: 'json' }
import { OPENING, SOUND_FILES } from './src/audio/soundFiles.ts'

// The sound files keep their addresses but are cached for good once downloaded (CacheFirst below):
// a fingerprint of each goes in its address, so a rebuilt file reaches everyone, and only that one
const soundbankVersions = Object.fromEntries(
  [...SOUND_FILES.map((f) => f.name), OPENING].map((name) => [
    name,
    createHash('sha256').update(readFileSync(new URL(`./public/soundfonts/${name}.sf3`, import.meta.url))).digest('hex').slice(0, 12),
  ]),
)

// What the first sound waits for, asked for by the page itself instead of one after the other as the code runs
function preloadPlayer(): Plugin {
  return {
    name: 'preload-player',
    transformIndexHtml: {
      order: 'post',
      handler(_, { bundle }) {
        const links = [{ rel: 'preload', as: 'fetch', crossorigin: true, href: `/soundfonts/${OPENING}.sf3?v=${soundbankVersions[OPENING]}` }]
        const tags = links.map((attrs) => ({ tag: 'link', attrs, injectTo: 'head' as const }))
        const files = Object.values(bundle ?? {})
        const player = files.find((f) => f.type === 'chunk' && f.facadeModuleId?.endsWith('/src/audio/player.ts'))
        const processor = files.find((f) => f.type === 'asset' && f.fileName.includes('spessasynth_processor'))
        if (processor) tags.push({ tag: 'link', attrs: { rel: 'preload', as: 'fetch', crossorigin: true, href: `/${processor.fileName}` }, injectTo: 'head' })
        if (player?.type === 'chunk') {
          for (const file of [player.fileName, ...player.imports]) tags.push({ tag: 'link', attrs: { rel: 'modulepreload', crossorigin: true, href: `/${file}` } as never, injectTo: 'head' })
        }
        return tags
      },
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  define: {
    __LIBRARY_VERSION__: JSON.stringify(createHash('sha256').update(readFileSync(new URL('./public/library/tunes.txt', import.meta.url))).digest('hex')),
    __APP_VERSION__: JSON.stringify(pkg.version),
    // The day of the newest entry under What's new
    __APP_DATE__: JSON.stringify(/^### (\d{4}-\d{2}-\d{2})$/m.exec(readFileSync(new URL('./CHANGELOG.md', import.meta.url), 'utf8'))?.[1] ?? ''),
    __SOUNDBANK_VERSIONS__: JSON.stringify(soundbankVersions),
  },
  plugins: [
    react(),
    preloadPlayer(),
    // Works offline after the first visit, sound bank included
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: false,
      includeAssets: ['favicon.svg', 'apple-touch-icon.png'],
      manifest: {
        name: 'OpenStand',
        short_name: 'OpenStand',
        description: 'Practice with a band in your browser: chord charts with generated bass, piano and drums.',
        theme_color: '#e6e1d6',
        background_color: '#e6e1d6',
        display: 'standalone',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,woff2,svg,png}'],
        // The PDF reader is only for players who add a PDF; it is cached when they first open one
        // Neither are the letters of the interface font that no part of the interface is written in
        globIgnores: ['**/node_modules/**/*', 'assets/pdf-*', 'assets/noto-sans-*{devanagari,vietnamese,extra,cyrillic-ext,greek-ext}-*'],
        // A new deploy takes over as soon as it is installed. Without these the worker waits until every
        // tab and the home-screen app are closed, which on an iPad can be weeks. The open page then
        // reloads into the new version itself (src/appUpdates.ts).
        skipWaiting: true,
        clientsClaim: true,
        // The sound files are cached the first time the app downloads them, so they are not fetched twice
        runtimeCaching: [
          {
            urlPattern: ({ url }) => /^\/assets\/pdf[-.]/.test(url.pathname),
            handler: 'CacheFirst',
            options: { cacheName: 'pdf-reader', expiration: { maxEntries: 4 } },
          },
          {
            urlPattern: ({ url }) => url.pathname.startsWith('/soundfonts/'),
            handler: 'CacheFirst',
            options: { cacheName: 'soundbank', expiration: { maxEntries: 2 * (SOUND_FILES.length + 1) } },
          },
        ],
      },
    }),
  ],
})
