import { createRouter, createWebHistory } from 'vue-router'

declare module 'vue-router' {
  interface RouteMeta {
    title?: string
    description?: string
    canonical?: string
  }
}

const DEFAULT_SEO = {
  title: 'Malaysia Inflation Calculator (1960–2026) | MYR CPI & Purchasing Power',
  description:
    'Calculate the equivalent purchasing power of the Malaysian Ringgit (MYR) from 1960 to 2026 using official DOSM Consumer Price Index (CPI / IHP) data by category, state, and Big Mac Index.',
  canonical: 'https://inflation-calc.xkre.me/',
}

const DETAILED_SEO = {
  title: 'Detailed Malaysia CPI Calculator (329 Categories) | Malaysia Inflation Calculator',
  description:
    'Compare Malaysian Ringgit (MYR) purchasing power across 329 granular MCOICOP 2018 CPI groups, classes, and subclasses (yearly & monthly, 2010–2026) using official DOSM data.',
  canonical: 'https://inflation-calc.xkre.me/detailed',
}

export const router = createRouter({
  history: createWebHistory(),
  routes: [
    {
      path: '/',
      name: 'simple',
      component: () => import('./views/SimpleCalculatorView.vue'),
      meta: DEFAULT_SEO,
    },
    {
      path: '/detailed',
      name: 'detailed',
      component: () => import('./views/DetailedCalculatorView.vue'),
      meta: DETAILED_SEO,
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

router.afterEach((to) => {
  const title = (to.meta.title as string) || DEFAULT_SEO.title
  const description = (to.meta.description as string) || DEFAULT_SEO.description
  const canonical = (to.meta.canonical as string) || DEFAULT_SEO.canonical

  document.title = title
  setMetaTag('meta[name="description"]', description)
  setMetaTag('meta[itemprop="description"]', description)
  setMetaTag('meta[property="og:title"]', title)
  setMetaTag('meta[property="og:description"]', description)
  setMetaTag('meta[property="og:url"]', canonical)
  setMetaTag('meta[name="twitter:title"]', title)
  setMetaTag('meta[name="twitter:description"]', description)

  const canonicalLink = document.querySelector<HTMLLinkElement>('link[rel="canonical"]')
  if (canonicalLink) {
    canonicalLink.setAttribute('href', canonical)
  }
})
