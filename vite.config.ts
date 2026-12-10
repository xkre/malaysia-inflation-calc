import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath, URL } from 'node:url'
import { defineConfig, type Plugin } from 'vite'
import vue from '@vitejs/plugin-vue'
import { VitePWA } from 'vite-plugin-pwa'
import { ROUTE_SEO, SITE_ORIGIN, type RouteSeoConfig } from './src/seo/routeSeoContent.ts'
import { cpiMalaysia } from './src/assets/data/cpiMalaysia.ts'

const escapeHtml = (value: string): string =>
  value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')

const buildBenchmarkRowsHtml = (): string => {
  const availableYears = Object.keys(cpiMalaysia)
    .map(Number)
    .filter((yr) => cpiMalaysia[yr]?.total !== undefined)
    .sort((a, b) => a - b)

  const latestYear = availableYears[availableYears.length - 1]
  const latestCpi = cpiMalaysia[latestYear]?.total
  if (!latestCpi) return ''

  const benchmarkYears = [1970, 1980, 1990, 2000, 2010, 2020]
  const rows = benchmarkYears
    .filter((yr) => cpiMalaysia[yr]?.total !== undefined && yr < latestYear)
    .map((yr) => {
      const startCpi = cpiMalaysia[yr].total!
      const ratio = latestCpi / startCpi
      const equivalent = (100 * ratio).toFixed(2)
      const changePct = ((ratio - 1) * 100).toFixed(1)
      return `<tr>
                  <td class="py-2 pr-3 font-medium text-gray-900 dark:text-gray-100">${yr}</td>
                  <td class="py-2 pr-3 tabular-nums">RM ${equivalent}</td>
                  <td class="py-2 pr-3 tabular-nums text-gray-600 dark:text-gray-400">+${changePct}%</td>
                  <td class="py-2 text-right"><a href="/?v1=100&amp;y1=${yr}&amp;y2=${latestYear}&amp;i=total&amp;p=1" class="text-blue-600 dark:text-blue-400 hover:underline font-medium">Calculate</a></td>
                </tr>`
    })
    .join('\n')

  return `<div>
          <h3 class="text-base font-semibold text-gray-900 dark:text-white mb-2">Quick Reference: Equivalent Value of RM100 in ${latestYear}</h3>
          <p class="text-xs text-gray-500 dark:text-gray-400 mb-3">Shows how much RM100 from a past year is equivalent to in ${latestYear}, based on official DOSM National Overall CPI (base 2010 = 100).</p>
          <div class="overflow-x-auto">
            <table class="w-full text-left border-collapse text-xs sm:text-sm">
              <thead>
                <tr class="border-b border-gray-200 dark:border-gray-700 text-gray-500 dark:text-gray-400">
                  <th class="py-2 pr-3 font-medium">From Year</th>
                  <th class="py-2 pr-3 font-medium">Equivalent in ${latestYear}</th>
                  <th class="py-2 pr-3 font-medium">Cumulative</th>
                  <th class="py-2 text-right font-medium">Action</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-gray-100 dark:divide-gray-800">
                ${rows}
              </tbody>
            </table>
          </div>
        </div>`
}

const buildJsonLdHtml = (seo: RouteSeoConfig): string => {
  const iconUrl = `${SITE_ORIGIN}/icon-192x192.png`

  const webSiteSchema = {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: 'Malaysia Inflation Calculator',
    alternateName: ['Kalkulator Inflasi Malaysia', 'inflation-calc.xkre.me'],
    url: `${SITE_ORIGIN}/`,
    publisher: {
      '@type': 'Organization',
      name: 'Malaysia Inflation Calculator',
      url: `${SITE_ORIGIN}/`,
      logo: {
        '@type': 'ImageObject',
        url: iconUrl,
        width: 192,
        height: 192,
      },
    },
  }

  const webAppSchema: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: seo.appName,
    ...(seo.appAlternateName ? { alternateName: seo.appAlternateName } : {}),
    url: seo.url,
    image: iconUrl,
    description: seo.description,
    applicationCategory: 'FinanceApplication',
    operatingSystem: 'All',
    inLanguage: 'en-MY',
    isAccessibleForFree: true,
    offers: {
      '@type': 'Offer',
      price: '0',
      priceCurrency: 'MYR',
    },
    creator: {
      '@type': 'Organization',
      name: 'Malaysia Inflation Calculator',
      url: `${SITE_ORIGIN}/`,
      logo: {
        '@type': 'ImageObject',
        url: iconUrl,
        width: 192,
        height: 192,
      },
    },
  }

  const faqSchema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: seo.faqs.map((faq) => ({
      '@type': 'Question',
      name: faq.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: faq.answer,
      },
    })),
  }

  return `<script type="application/ld+json">${JSON.stringify(webSiteSchema)}</script>
    <script type="application/ld+json">${JSON.stringify(webAppSchema)}</script>
    <script type="application/ld+json">${JSON.stringify(faqSchema)}</script>`
}

const buildPrerenderedBodyHtml = (seo: RouteSeoConfig): string => {
  const containerClass = seo.key === 'advanced' ? 'max-w-screen-md' : 'max-w-screen-sm'
  const tabClass = (active: boolean) =>
    active
      ? 'text-center py-2 px-3 rounded-md text-sm font-medium bg-white text-blue-600 shadow-sm dark:bg-gray-700 dark:text-blue-300 flex items-center justify-center no-underline'
      : 'text-center py-2 px-3 rounded-md text-sm font-medium text-gray-600 dark:text-gray-400 flex items-center justify-center no-underline'

  const highlightsOrTableHtml =
    seo.key === 'simple'
      ? buildBenchmarkRowsHtml()
      : `<div class="grid gap-3 sm:grid-cols-3">
          ${(seo.highlights ?? [])
            .map(
              (item) => `<div class="rounded-md border border-gray-200 dark:border-gray-700/80 bg-gray-50/70 dark:bg-gray-900/30 p-3.5">
              <h3 class="text-sm font-semibold text-gray-900 dark:text-white">${escapeHtml(item.title)}</h3>
              <p class="mt-1 text-xs leading-relaxed text-gray-600 dark:text-gray-400">${escapeHtml(item.description)}</p>
            </div>`
            )
            .join('\n')}
        </div>`

  const faqsHtml = seo.faqs
    .map(
      (faq) => `<div>
          <h4 class="font-semibold text-gray-900 dark:text-white">${escapeHtml(faq.question)}</h4>
          <p class="mt-1">${escapeHtml(faq.answer)}</p>
        </div>`
    )
    .join('\n')

  const crossLinks = [
    seo.key !== 'simple'
      ? '<a href="/" class="text-blue-600 dark:text-blue-400 hover:underline font-medium">Simple CPI &amp; State Calculator (1960–2026)</a>'
      : '',
    seo.key !== 'detailed'
      ? '<a href="/detailed" class="text-blue-600 dark:text-blue-400 hover:underline font-medium">Detailed 329-Category MCOICOP Calculator</a>'
      : '',
    seo.key !== 'advanced'
      ? '<a href="/advanced" class="text-blue-600 dark:text-blue-400 hover:underline font-medium">Advanced Custom CPI Basket &amp; PriceCatcher Cart</a>'
      : '',
  ]
    .filter(Boolean)
    .join('\n')

  return `<div class="min-h-screen flex flex-col">
      <header class="border-b border-gray-300 dark:border-gray-700 py-3.5 flex items-center mb-14">
        <div class="container mx-auto px-4 xl:px-0 flex justify-between items-center">
          <a href="/" class="flex space-x-4 items-center">
            <img src="/logo.png" width="28" height="28" alt="Malaysia Inflation Calculator" />
          </a>
          <a href="https://github.com/xkre/malaysia-inflation-calc" target="_blank" rel="noopener noreferrer" class="text-sm text-gray-700 dark:text-gray-300 hover:underline">GitHub</a>
        </div>
      </header>

      <section class="mx-auto px-4 md:px-0 mb-8 ${containerClass}">
        <h1 class="text-3xl md:text-5xl mb-4 dark:text-white">${escapeHtml(seo.h1)}</h1>
        <p class="text-lg text-gray-700 dark:text-gray-300">${escapeHtml(seo.intro)}</p>
      </section>

      <main class="container mx-auto px-4 md:px-0">
        <div class="mx-auto ${containerClass}">
          <nav aria-label="Calculator sections" class="bg-gray-100 dark:bg-gray-800 p-1 rounded-lg grid grid-cols-3 gap-1 mb-7">
            <a href="/" class="${tabClass(seo.key === 'simple')}">Simple</a>
            <a href="/detailed" class="${tabClass(seo.key === 'detailed')}">Detailed</a>
            <a href="/advanced" class="${tabClass(seo.key === 'advanced')}">Advanced</a>
          </nav>

          <noscript>
            <p class="mb-6 rounded-md border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900">
              Please enable JavaScript to use the interactive inflation calculator controls and charts.
            </p>
          </noscript>

          <section aria-label="${escapeHtml(seo.guideHeading)}" class="mt-10 rounded-md border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800/40 px-4 py-5 sm:px-6 space-y-6 text-sm leading-relaxed text-gray-700 dark:text-gray-300">
            <div>
              <h2 class="text-lg font-semibold text-gray-900 dark:text-white">${escapeHtml(seo.guideHeading)}</h2>
              <p class="mt-1 text-gray-600 dark:text-gray-400">${escapeHtml(seo.guideIntro)}</p>
            </div>
            ${highlightsOrTableHtml}
            <div class="space-y-4 border-t border-gray-200 dark:border-gray-700 pt-5">
              <h3 class="text-base font-semibold text-gray-900 dark:text-white">Frequently Asked Questions</h3>
              ${faqsHtml}
            </div>
            <nav aria-label="Explore other calculator modes" class="border-t border-gray-200 dark:border-gray-700 pt-4 text-xs text-gray-600 dark:text-gray-400 flex flex-wrap items-center gap-x-4 gap-y-1.5">
              <span class="font-medium text-gray-700 dark:text-gray-300">Explore other tools:</span>
              ${crossLinks}
            </nav>
          </section>
        </div>
      </main>

      <footer class="container mx-auto px-4 md:px-0 mt-28 pb-10">
        <div class="mx-auto ${containerClass}">
          <p class="text-sm font-semibold dark:text-gray-200">Data sources:</p>
          <p class="text-sm mt-2 text-gray-600 dark:text-gray-400">
            Official Consumer Price Index (CPI / IHP) and PriceCatcher datasets published by the Department of Statistics Malaysia (DOSM / OpenDOSM) and KPDN, alongside World Bank historical inflation and The Economist Big Mac Index.
          </p>
        </div>
      </footer>
    </div>`
}

const applyRouteSeoToHtml = (templateHtml: string, seo: RouteSeoConfig): string => {
  const escapedTitle = escapeHtml(seo.title)
  const escapedDesc = escapeHtml(seo.description)
  const escapedUrl = escapeHtml(seo.url)

  return templateHtml
    .replace(/<title>.*?<\/title>/, `<title>${escapedTitle}</title>`)
    .replace(
      /<meta name="description" content="[^"]*">/,
      `<meta name="description" content="${escapedDesc}">`
    )
    .replace(
      /<link rel="canonical" href="[^"]*"\s*\/?>/,
      `<link rel="canonical" href="${escapedUrl}" />`
    )
    .replace(
      /<meta itemprop="name" content="[^"]*">/,
      `<meta itemprop="name" content="${escapeHtml(seo.appName)}">`
    )
    .replace(
      /<meta itemprop="description" content="[^"]*">/,
      `<meta itemprop="description" content="${escapedDesc}">`
    )
    .replace(
      /<meta property="og:title" content="[^"]*">/,
      `<meta property="og:title" content="${escapedTitle}">`
    )
    .replace(
      /<meta property="og:description" content="[^"]*">/,
      `<meta property="og:description" content="${escapedDesc}">`
    )
    .replace(
      /<meta property="og:url" content="[^"]*">/,
      `<meta property="og:url" content="${escapedUrl}">`
    )
    .replace(
      /<meta name="twitter:title" content="[^"]*">/,
      `<meta name="twitter:title" content="${escapedTitle}">`
    )
    .replace(
      /<meta name="twitter:description" content="[^"]*">/,
      `<meta name="twitter:description" content="${escapedDesc}">`
    )
    .replace(
      /<!--SEO_JSONLD_START-->[\s\S]*?<!--SEO_JSONLD_END-->/,
      `<!--SEO_JSONLD_START-->\n    ${buildJsonLdHtml(seo)}\n    <!--SEO_JSONLD_END-->`
    )
    .replace(
      /<div id="app">(?:<!--SEO_PRERENDER_APP-->|<!--SEO_APP_START-->[\s\S]*?<!--SEO_APP_END-->)<\/div>/,
      `<div id="app"><!--SEO_APP_START-->${buildPrerenderedBodyHtml(seo)}<!--SEO_APP_END--></div>`
    )
}

function staticSeoRoutesPlugin(): Plugin {
  let outDir = 'dist'

  return {
    name: 'static-seo-routes',
    apply: 'build',
    configResolved(config) {
      outDir = config.build.outDir
    },
    transformIndexHtml: {
      order: 'post',
      handler(html) {
        // Render full static SEO HTML + JSON-LD into dist/index.html BEFORE VitePWA hashes it
        return applyRouteSeoToHtml(html, ROUTE_SEO.simple)
      },
    },
    closeBundle() {
      const indexPath = path.resolve(outDir, 'index.html')
      if (!fs.existsSync(indexPath)) return

      // Read final dist/index.html (includes VitePWA's <link rel="manifest"> tag)
      const builtIndexHtml = fs.readFileSync(indexPath, 'utf-8')

      // GitHub Pages SPA fallback for unknown routes (noindex prevents soft-404 indexing)
      const notFoundHtml = builtIndexHtml
        .replace(
          /<meta name="viewport"[^>]*>/,
          (match) => `${match}\n    <meta name="robots" content="noindex" />`
        )
        .replace(/<!--SEO_JSONLD_START-->[\s\S]*?<!--SEO_JSONLD_END-->/, '')
        .replace(/<!--SEO_APP_START-->[\s\S]*?<!--SEO_APP_END-->/, '')
      fs.writeFileSync(path.resolve(outDir, '404.html'), notFoundHtml, 'utf-8')

      // Emit dist/detailed.html and dist/advanced.html (NOT <dir>/index.html)
      // so GitHub Pages serves /detailed and /advanced with HTTP 200 and zero trailing-slash 301 redirect.
      const extraRoutes: Array<{ file: string; seo: RouteSeoConfig }> = [
        { file: 'detailed.html', seo: ROUTE_SEO.detailed },
        { file: 'advanced.html', seo: ROUTE_SEO.advanced },
      ]

      for (const { file, seo } of extraRoutes) {
        const routeHtml = applyRouteSeoToHtml(builtIndexHtml, seo)
        fs.writeFileSync(path.resolve(outDir, file), routeHtml, 'utf-8')
      }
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
        globIgnores: ['404.html', 'detailed.html', 'advanced.html', 'detailed/**', 'advanced/**', 'data/pricecatcher/**'],
        cleanupOutdatedCaches: true,
      },
      manifest: {
        name: 'Malaysia Inflation Calculator',
        short_name: 'InflationCalc',
        description: 'Simple calculator that calculates the equivalent purchasing power between two time periods',
        icons: [
          {
            src: 'favicon-48x48.png',
            sizes: '48x48',
            type: 'image/png',
          },
          {
            src: 'favicon-96x96.png',
            sizes: '96x96',
            type: 'image/png',
          },
          {
            src: 'logo.png',
            sizes: '160x160',
            type: 'image/png',
          },
          {
            src: 'icon-192x192.png',
            sizes: '192x192',
            type: 'image/png',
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
