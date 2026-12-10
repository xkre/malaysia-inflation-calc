import { createRouter, createWebHistory } from 'vue-router'
import SimpleCalculatorView from './views/SimpleCalculatorView.vue'
import { ROUTE_SEO } from './seo/routeSeoContent'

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
