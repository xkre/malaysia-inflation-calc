import type { RouteLocationNormalizedLoaded, Router } from 'vue-router'

const MATOMO_HOST = 'https://analytics.xkre.me'
const MATOMO_SITE_ID = 1
const HEARTBEAT_INTERVAL_SECONDS = 15

const buildFullUrl = (router: Router, fullPath: string): string => {
  const resolvedHref = router.resolve(fullPath).href
  return new URL(resolvedHref, window.location.origin).href
}

const trackPageView = (
  router: Router,
  to: RouteLocationNormalizedLoaded,
  from?: RouteLocationNormalizedLoaded
) => {
  const paq = window._paq
  if (!paq) return

  if (from && from.matched.length > 0 && from.fullPath) {
    paq.push(['setReferrerUrl', buildFullUrl(router, from.fullPath)])
  }

  paq.push(['setCustomUrl', buildFullUrl(router, to.fullPath)])
  paq.push(['setDocumentTitle', to.meta.title || document.title || to.fullPath])
  paq.push(['trackPageView'])
}

const loadMatomoScript = (scriptSrc: string) => {
  if (document.querySelector(`script[src="${scriptSrc}"]`)) return

  const script = document.createElement('script')
  script.async = true
  script.src = scriptSrc

  const firstScript = document.getElementsByTagName('script')[0]
  if (firstScript?.parentNode) {
    firstScript.parentNode.insertBefore(script, firstScript)
  } else {
    document.head.appendChild(script)
  }
}

export const useMatomo = (router: Router) => {
  const paq: MatomoQueue = (window._paq = window._paq || ([] as MatomoCommand[]))

  paq.push(['setTrackerUrl', `${MATOMO_HOST}/matomo.php`])
  paq.push(['setSiteId', MATOMO_SITE_ID])
  paq.push(['enableLinkTracking'])
  paq.push(['enableHeartBeatTimer', HEARTBEAT_INTERVAL_SECONDS])

  loadMatomoScript(`${MATOMO_HOST}/matomo.js`)

  router.isReady().then(() => {
    trackPageView(router, router.currentRoute.value)

    router.afterEach((to, from, failure) => {
      if (failure) return
      if (to.fullPath === from.fullPath) return

      trackPageView(router, to, from)
    })
  })
}
