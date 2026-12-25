import { watch } from 'vue'
import { createRouter, createWebHistory } from 'vue-router'
import SimpleCalculatorView from './views/SimpleCalculatorView.vue'
import { buildSeoSchemas, getRouteSeoConfig, ROUTE_SEO } from './seo/routeSeoContent'
import { locale, type Locale } from './state/localeState'

declare module 'vue-router' {
  interface RouteMeta {
    title?: string
    description?: string
    canonical?: string
  }
}

const DEFAULT_SEO = {
  title: ROUTE_SEO.simple.title,
  description: ROUTE_SEO.simple.description,
  canonical: ROUTE_SEO.simple.url,
}

const DETAILED_SEO = {
  title: ROUTE_SEO.detailed.title,
  description: ROUTE_SEO.detailed.description,
  canonical: ROUTE_SEO.detailed.url,
}

const ADVANCED_SEO = {
  title: ROUTE_SEO.advanced.title,
  description: ROUTE_SEO.advanced.description,
  canonical: ROUTE_SEO.advanced.url,
}

export const router = createRouter({
  history: createWebHistory(),
  routes: [
    {
      path: '/',
      name: 'simple',
      component: SimpleCalculatorView,
      meta: DEFAULT_SEO,
    },
    {
      path: '/detailed',
      name: 'detailed',
      component: () => import('./views/DetailedCalculatorView.vue'),
      meta: DETAILED_SEO,
    },
    {
      path: '/advanced',
      name: 'advanced',
      component: () => import('./views/AdvancedCalculatorView.vue'),
      meta: ADVANCED_SEO,
    },
    {
      path: '/:pathMatch(.*)*',
      redirect: { name: 'simple' },
    },
  ],
})

const setMetaTag = (selector: string, content: string) => {
  const el = document.querySelector<HTMLMetaElement>(selector)
  if (el) {
    el.setAttribute('content', content)
  }
}

export const applyRouteSeoMeta = (routeName: unknown, currentLocale: Locale = locale.value) => {
  const seo = getRouteSeoConfig(routeName, currentLocale)

  document.title = seo.title
  setMetaTag('meta[name="description"]', seo.description)
  setMetaTag('meta[itemprop="name"]', seo.appName)
  setMetaTag('meta[itemprop="description"]', seo.description)
  setMetaTag('meta[property="og:title"]', seo.title)
  setMetaTag('meta[property="og:description"]', seo.description)
  setMetaTag('meta[property="og:url"]', seo.url)
  setMetaTag('meta[property="og:locale"]', currentLocale === 'ms' ? 'ms_MY' : 'en_MY')
  setMetaTag('meta[property="og:locale:alternate"]', currentLocale === 'ms' ? 'en_MY' : 'ms_MY')
  setMetaTag(
    'meta[property="og:site_name"]',
    currentLocale === 'ms' ? 'Kalkulator Inflasi Malaysia' : 'Malaysia Inflation Calculator'
  )
  const ogImageAlt =
    currentLocale === 'ms'
      ? 'Kad pratonton Kalkulator Inflasi Malaysia (1960–2026) memaparkan kuasa beli MYR dan carta perkembangan IHP DOSM'
      : 'Malaysia Inflation Calculator (1960–2026) preview card showing MYR purchasing power and DOSM CPI progression chart'
  setMetaTag('meta[property="og:image:alt"]', ogImageAlt)
  setMetaTag('meta[name="twitter:image:alt"]', ogImageAlt)
  setMetaTag('meta[name="twitter:title"]', seo.title)
  setMetaTag('meta[name="twitter:description"]', seo.description)

  const canonicalLink = document.querySelector<HTMLLinkElement>('link[rel="canonical"]')
  if (canonicalLink) {
    canonicalLink.setAttribute('href', seo.url)
  }

  const isNoIndex = Boolean(
    document.querySelector('meta[name="robots"][content*="noindex"]')
  )
  document.head
    .querySelectorAll('script[type="application/ld+json"][data-seo-jsonld]')
    .forEach((node) => node.remove())
  if (!isNoIndex) {
    for (const schema of buildSeoSchemas(seo, currentLocale)) {
      const script = document.createElement('script')
      script.type = 'application/ld+json'
      script.setAttribute('data-seo-jsonld', '')
      script.textContent = JSON.stringify(schema)
      document.head.appendChild(script)
    }
  }
}

router.afterEach((to) => {
  applyRouteSeoMeta(to.name, locale.value)
})

watch(locale, (nextLocale) => {
  applyRouteSeoMeta(router.currentRoute.value.name, nextLocale)
})
