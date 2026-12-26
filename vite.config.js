import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

const names = { en: 'Calculator', es: 'Calculadora', fr: 'Calculatrice', de: 'Taschenrechner', ru: 'Калькулятор', zh: '计算器', it: 'Calcolatrice' }
const descs = { en: 'A modern, offline-capable calculator', es: 'Una calculadora moderna, disponible sin conexión', fr: 'Une calculatrice moderne, utilisable hors ligne', de: 'Ein moderner Taschenrechner für offline', ru: 'Современный офлайн-калькулятор', zh: '一个现代离线计算器', it: 'Una calcolatrice moderna e funzionale' }

export default defineConfig({
  plugins: [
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
          { src: '/logo-192.png', sizes: '192x192', type: 'image/png', purpose: 'any maskable' },
          { src: '/logo-512.png', sizes: '512x512', type: 'image/png', purpose: 'any maskable' },
          { src: '/img/calculator_x48.png', sizes: '48x48', type: 'image/png' },
          { src: '/img/calculator_x72.png', sizes: '72x72', type: 'image/png' },
          { src: '/img/calculator_x96.png', sizes: '96x96', type: 'image/png' },
          { src: '/img/calculator_x128.png', sizes: '128x128', type: 'image/png' },
          { src: '/img/calculator_x384.png', sizes: '384x384', type: 'image/png' },
          { src: '/img/calculator_x512.png', sizes: '512x512', type: 'image/png' },
        ],
        categories: ['utilities', 'productivity'],
      },
      workbox: { clientsClaim: true, skipWaiting: true, runtimeCaching: [] },
      devOptions: { enabled: false },
    }),
  ],
  server: { port: 5173 },
})
