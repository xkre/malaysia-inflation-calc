import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath, URL } from 'node:url'
import { defineConfig, type Plugin } from 'vite'
import vue from '@vitejs/plugin-vue'
import { VitePWA } from 'vite-plugin-pwa'

function staticSeoRoutesPlugin(): Plugin {
  let outDir = 'dist'

  return {
    name: 'static-seo-routes',
    configResolved(config) {
      outDir = config.build.outDir
    },
    closeBundle() {
      const indexPath = path.resolve(outDir, 'index.html')
      if (!fs.existsSync(indexPath)) return

      const baseHtml = fs.readFileSync(indexPath, 'utf-8')

      // GitHub Pages SPA fallback for unknown routes
      fs.writeFileSync(path.resolve(outDir, '404.html'), baseHtml, 'utf-8')

      // Static HTML entry for /detailed so GitHub Pages returns HTTP 200 with route-specific metadata
      const detailedTitle =
        'Detailed Malaysia CPI Calculator (329 Categories) | Malaysia Inflation Calculator'
      const detailedDesc =
        'Compare Malaysian Ringgit (MYR) purchasing power across 329 granular MCOICOP 2018 CPI groups, classes, and subclasses (yearly &amp; monthly, 2010–2026) using official DOSM data.'
      const detailedUrl = 'https://inflation-calc.xkre.me/detailed'

      const detailedHtml = baseHtml
        .replace(/<title>.*?<\/title>/, `<title>${detailedTitle}</title>`)
        .replace(
          /<meta name="description" content="[^"]*">/,
          `<meta name="description" content="${detailedDesc}">`
        )
        .replace(
          /<link rel="canonical" href="[^"]*"\s*\/?>/,
          `<link rel="canonical" href="${detailedUrl}" />`
        )
        .replace(
          /<meta itemprop="description" content="[^"]*">/,
          `<meta itemprop="description" content="${detailedDesc}">`
        )
        .replace(
          /<meta property="og:title" content="[^"]*">/,
          `<meta property="og:title" content="${detailedTitle}">`
        )
        .replace(
          /<meta property="og:description" content="[^"]*">/,
          `<meta property="og:description" content="${detailedDesc}">`
        )
        .replace(
          /<meta property="og:url" content="[^"]*">/,
          `<meta property="og:url" content="${detailedUrl}">`
        )
        .replace(
          /<meta name="twitter:title" content="[^"]*">/,
          `<meta name="twitter:title" content="${detailedTitle}">`
        )
        .replace(
          /<meta name="twitter:description" content="[^"]*">/,
          `<meta name="twitter:description" content="${detailedDesc}">`
        )

      const detailedDir = path.resolve(outDir, 'detailed')
      fs.mkdirSync(detailedDir, { recursive: true })
      fs.writeFileSync(path.resolve(detailedDir, 'index.html'), detailedHtml, 'utf-8')
    },
  }
}

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [
    vue(),
    VitePWA({
      registerType: 'prompt',
      workbox: {
        globPatterns: ['**/*.{js,css,html,ico,png,svg}'],
        globIgnores: ['404.html', 'detailed/**'],
        cleanupOutdatedCaches: true,
      },
      manifest: {
        name: 'Malaysia Inflation Calculator',
        short_name: 'InflationCalc',
        description: 'Simple calculator that calculates the equivalent purchasing power between two time periods',
        icons: [
          {
            src: 'logo.png',
            sizes: '160x160',
            type: 'image/png'
          },
        ]
      }
    }),
    staticSeoRoutesPlugin(),
  ],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
})
