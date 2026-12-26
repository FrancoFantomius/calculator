import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'
import { cp, mkdir, readdir } from 'node:fs/promises'
import { resolve } from 'node:path'
import { existsSync } from 'node:fs'

// Local M3 icon SVGs (img/M3-icons/, via `npm run icons`) are precached
// so icons work offline like the app icons; they are copied in closeBundle
// (after Workbox's glob scan), hence the explicit entries below.
const m3Icons = existsSync(resolve(process.cwd(), 'img/M3-icons'))
  ? (await readdir(resolve(process.cwd(), 'img/M3-icons'))).filter(f => f.endsWith('.svg')).sort()
  : []

// Icons live in ./img (served from the project root in dev) but Vite
// does not copy them into dist/ on build, so copy them explicitly.
function copyIcons() {
  return {
    name: 'copy-icons',
    async closeBundle() {
      const out = resolve(process.cwd(), 'dist/img')
      await mkdir(out, { recursive: true })
      for (const name of ['icon.svg', 'icon_x48.png', 'icon_x72.png', 'icon_x96.png', 'icon_x128.png', 'icon_x192.png', 'icon_x384.png', 'icon_x512.png']) {
        await cp(resolve(process.cwd(), 'img', name), resolve(out, name))
      }
      if (m3Icons.length) {
        await mkdir(resolve(out, 'M3-icons'), { recursive: true })
        for (const name of m3Icons) {
          await cp(resolve(process.cwd(), 'img', 'M3-icons', name), resolve(out, 'M3-icons', name))
        }
      }
    },
  }
}

const names = { en: 'Calculator', es: 'Calculadora', fr: 'Calculatrice', de: 'Taschenrechner', ru: 'Калькулятор', zh: '计算器', it: 'Calcolatrice' }
const descs = { en: 'A modern, offline-capable calculator', es: 'Una calculadora moderna, disponible sin conexión', fr: 'Une calculatrice moderne, utilisable hors ligne', de: 'Ein moderner Taschenrechner für offline', ru: 'Современный офлайн-калькулятор', zh: '一个现代离线计算器', it: 'Una calcolatrice moderna e funzionale' }

export default defineConfig({
  plugins: [
    copyIcons(),
    VitePWA({
      registerType: 'autoUpdate',
      manifest: {
        lang: 'it', name: 'Calcolatrice', short_name: 'Calcolatrice',
        name_localized: names, short_name_localized: names,
        description: 'Una calcolatrice semplice, moderna e funzionale',
        description_localized: descs,
        start_url: '/', scope: '/', display: 'standalone',
        background_color: '#6750a4', theme_color: '#6750a4',
        icons: [
          { src: '/img/icon_x192.png', sizes: '192x192', type: 'image/png', purpose: 'any maskable' },
          { src: '/img/icon_x512.png', sizes: '512x512', type: 'image/png', purpose: 'any maskable' },
          { src: '/img/icon.svg', sizes: 'any', type: 'image/svg+xml' },
          { src: '/img/icon_x48.png', sizes: '48x48', type: 'image/png' },
          { src: '/img/icon_x72.png', sizes: '72x72', type: 'image/png' },
          { src: '/img/icon_x96.png', sizes: '96x96', type: 'image/png' },
          { src: '/img/icon_x128.png', sizes: '128x128', type: 'image/png' },
          { src: '/img/icon_x384.png', sizes: '384x384', type: 'image/png' },
        ],
        categories: ['utilities', 'productivity'],
      },
      workbox: {
        clientsClaim: true, skipWaiting: true, runtimeCaching: [],
        // Copied from ./img by the copyIcons plugin in closeBundle,
        // after Workbox's glob scan, so precache them explicitly.
        additionalManifestEntries: [
          ...m3Icons.map(name => ({ url: `/img/M3-icons/${name}`, revision: null })),
          { url: '/img/icon.svg', revision: null },
          { url: '/img/icon_x48.png', revision: null },
          { url: '/img/icon_x72.png', revision: null },
          { url: '/img/icon_x96.png', revision: null },
          { url: '/img/icon_x128.png', revision: null },
          { url: '/img/icon_x192.png', revision: null },
          { url: '/img/icon_x384.png', revision: null },
          { url: '/img/icon_x512.png', revision: null },
        ],
      },
      devOptions: { enabled: false },
    }),
  ],
  build: {
    rollupOptions: {
      input: {
        main: 'index.html',
        equations: 'equations.html',
        settings: 'settings.html',
      },
    },
  },
  server: { port: 5173 },
})
