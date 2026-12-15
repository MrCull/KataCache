/**
 * Google Analytics 4 on the app only, never the runner
 * (docs/decisions/2026-12-15-google-analytics.md). Off unless the production
 * build sets GA_MEASUREMENT_ID, so development, tests and previews send nothing.
 * Events carry ids, languages and numbers only: never code, names or free text.
 */
import type { Router } from 'vue-router'

type Params = Record<string, string | number | boolean>
type Gtag = (...args: unknown[]) => void

let gtag: Gtag | null = null

export function initAnalytics(measurementId: string = __GA_ID__): void {
  if (!measurementId || gtag) return
  const w = window as unknown as { dataLayer?: unknown[] }
  const dataLayer = (w.dataLayer ??= [])
  // gtag.js reads `arguments` objects from the data layer, not arrays.
  gtag = function () {
    // eslint-disable-next-line prefer-rest-params
    dataLayer.push(arguments)
  }
  gtag('js', new Date())
  gtag('config', measurementId, {
    // Page views are sent on each route change instead (trackPageViews).
    send_page_view: false,
    // A host-only cookie: kata-cache.com sees it, run.kata-cache.com never does.
    cookie_domain: 'none',
    cookie_flags: 'SameSite=Strict;Secure',
  })
  const script = document.createElement('script')
  script.async = true
  script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(measurementId)}`
  document.head.append(script)
}

export function track(event: string, params: Params = {}): void {
  gtag?.('event', event, params)
}

/** One page view per navigation, so each challenge and language counts as a page. */
export function trackPageViews(router: Router): void {
  router.afterEach((to, _from, failure) => {
    if (failure) return
    track('page_view', { page_location: `${location.origin}${to.fullPath}` })
  })
}
