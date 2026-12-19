/**
 * Generates `staticwebapp.config.json` for the two Azure Static Web Apps.
 * The same output is used by `scripts/serve-dist.mjs` to emulate SWA locally
 * and in CI, so the headers under test are the headers we deploy.
 */
import { parseOriginList, parseOriginRule } from '../packages/contracts/src/origins.ts'

const COMMON_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
  // Asks the browser to keep each origin in its own agent cluster (and, where it
  // can, its own process), even though the runner and app now share a site.
  'Origin-Agent-Cluster': '?1',
  'Permissions-Policy':
    'accelerometer=(), camera=(), geolocation=(), gyroscope=(), magnetometer=(), microphone=(), payment=(), usb=(), interest-cohort=()',
}

const CACHE_ROUTES = [
  { route: '/assets/*', headers: { 'Cache-Control': 'public, max-age=31536000, immutable' } },
  { route: '/content/packs/*', headers: { 'Cache-Control': 'public, max-age=31536000, immutable' } },
  { route: '/content/index.json', headers: { 'Cache-Control': 'no-cache' } },
  { route: '/', headers: { 'Cache-Control': 'no-cache' } },
  { route: '/index.html', headers: { 'Cache-Control': 'no-cache' } },
  // The static pages for crawlers (scripts/seo-pages.ts) name hashed assets too.
  { route: '/solve/*', headers: { 'Cache-Control': 'no-cache' } },
  { route: '/progress', headers: { 'Cache-Control': 'no-cache' } },
  { route: '/about', headers: { 'Cache-Control': 'no-cache' } },
  { route: '/licences', headers: { 'Cache-Control': 'no-cache' } },
  { route: '/diagnostics', headers: { 'Cache-Control': 'no-cache' } },
  { route: '/404.html', headers: { 'Cache-Control': 'no-cache' } },
]

/**
 * The catalogue moved from `/challenges` to `/` on 19 December 2026. Search
 * engines and old links still know the old address, so it answers with a
 * permanent redirect. Listed before the other routes: the host uses the first
 * route that matches.
 */
const MOVED_ROUTES = [
  { route: '/challenges', redirect: '/', statusCode: 301 },
  { route: '/challenges/*', redirect: '/', statusCode: 301 },
]

/** Cloudflare Web Analytics: the beacon script and where it reports. App only, never the runner. */
export const CLOUDFLARE_BEACON = {
  script: 'https://static.cloudflareinsights.com/beacon.min.js',
  report: 'https://cloudflareinsights.com',
}

/**
 * Google Analytics 4 hosts, from Google's tag CSP guide
 * (https://developers.google.com/tag-platform/tag-manager/csp). Country domains
 * must be listed one by one: `google.co.uk` covers UK visitors. The ads-only
 * host (pagead2.googlesyndication.com) is left out. App only, never the runner.
 */
const GOOGLE_COLLECT = ['https://www.googletagmanager.com', 'https://*.google-analytics.com', 'https://*.google.com', 'https://*.google.co.uk', 'https://*.g.doubleclick.net']
export const GOOGLE_ANALYTICS = {
  script: ['https://www.googletagmanager.com'],
  connect: GOOGLE_COLLECT,
  img: GOOGLE_COLLECT,
}

/** `analytics` turns on Cloudflare Web Analytics, `google` turns on Google Analytics 4. */
export function webConfig(opts: { runnerOrigin: string; analytics?: boolean; google?: boolean }) {
  const runner = parseOriginRule(opts.runnerOrigin)
  if (runner.wildcard) throw new Error('RUNNER_ORIGIN must be an exact origin')
  const analytics = opts.analytics ?? false
  const ga = opts.google ?? false
  const extra = (on: boolean, hosts: string[]) => (on ? hosts.map((h) => ` ${h}`).join('') : '')
  const csp = [
    "default-src 'self'",
    // .NET WebAssembly (C# analysis in a worker) needs to compile Wasm; no JS eval.
    `script-src 'self' 'wasm-unsafe-eval'${extra(analytics, [CLOUDFLARE_BEACON.script])}${extra(ga, GOOGLE_ANALYTICS.script)}`,
    // Monaco creates <style> elements and style attributes at runtime. Scripts
    // stay 'self'; img/font/connect stay 'self', so inline CSS can't phone home.
    "style-src 'self' 'unsafe-inline'",
    `img-src 'self' data:${extra(ga, GOOGLE_ANALYTICS.img)}`,
    "font-src 'self'",
    `connect-src 'self'${extra(analytics, [CLOUDFLARE_BEACON.report])}${extra(ga, GOOGLE_ANALYTICS.connect)}`,
    `frame-src ${runner.source}`,
    "worker-src 'self'",
    "object-src 'none'",
    "base-uri 'none'",
    "form-action 'none'",
    "frame-ancestors 'none'",
  ].join('; ')
  return {
    // No SPA fallback: every route the app has is a file (scripts/seo-pages.ts),
    // so any other URL is a real 404, which search engines need to see. The
    // 404 page is the app, so the router still shows its not-found page.
    responseOverrides: { '404': { rewrite: '/404.html', statusCode: 404 } },
    routes: [...MOVED_ROUTES, ...CACHE_ROUTES],
    globalHeaders: {
      ...COMMON_HEADERS,
      // Cloudflare rejects beacon reports that arrive without a Referer. Send
      // the origin only, never the path, and nothing from https to http.
      ...(analytics ? { 'Referrer-Policy': 'strict-origin' } : {}),
      'Content-Security-Policy': csp,
      'Cross-Origin-Opener-Policy': 'same-origin',
    },
    mimeTypes: { '.wasm': 'application/wasm', '.json': 'application/json' },
  }
}

export function runnerConfig(opts: { appOrigins: string }) {
  const parents = parseOriginList(opts.appOrigins)
  if (parents.length === 0) throw new Error('APP_ORIGINS must list at least one origin')
  const csp = [
    "default-src 'none'",
    "script-src 'self' 'wasm-unsafe-eval'",
    "connect-src 'self'",
    "worker-src 'self'",
    "style-src 'self'",
    "img-src 'self'",
    "base-uri 'none'",
    "form-action 'none'",
    `frame-ancestors ${parents.map((p) => p.source).join(' ')}`,
  ].join('; ')
  return {
    routes: CACHE_ROUTES,
    globalHeaders: {
      ...COMMON_HEADERS,
      'Content-Security-Policy': csp,
      'Cross-Origin-Resource-Policy': 'same-origin',
    },
    // .bin: the Java compiler's class libraries (scripts/java-runtime.ts).
    mimeTypes: { '.wasm': 'application/wasm', '.json': 'application/json', '.bin': 'application/octet-stream' },
  }
}
