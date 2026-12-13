/**
 * Generates `staticwebapp.config.json` for the two Azure Static Web Apps.
 * The same output is used by `scripts/serve-dist.mjs` to emulate SWA locally
 * and in CI, so the headers under test are the headers we deploy.
 */
import { parseOriginList, parseOriginRule } from '../packages/contracts/src/origins.ts'

const COMMON_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
  'Permissions-Policy':
    'accelerometer=(), camera=(), geolocation=(), gyroscope=(), magnetometer=(), microphone=(), payment=(), usb=(), interest-cohort=()',
}

const CACHE_ROUTES = [
  { route: '/assets/*', headers: { 'Cache-Control': 'public, max-age=31536000, immutable' } },
  { route: '/content/packs/*', headers: { 'Cache-Control': 'public, max-age=31536000, immutable' } },
  { route: '/content/index.json', headers: { 'Cache-Control': 'no-cache' } },
  { route: '/', headers: { 'Cache-Control': 'no-cache' } },
  { route: '/index.html', headers: { 'Cache-Control': 'no-cache' } },
]

export function webConfig(opts: { runnerOrigin: string }) {
  const runner = parseOriginRule(opts.runnerOrigin)
  if (runner.wildcard) throw new Error('RUNNER_ORIGIN must be an exact origin')
  const csp = [
    "default-src 'self'",
    // .NET WebAssembly (C# analysis in a worker) needs to compile Wasm; no JS eval.
    "script-src 'self' 'wasm-unsafe-eval'",
    // Monaco creates <style> elements and style attributes at runtime. Scripts
    // stay 'self'; img/font/connect stay 'self', so inline CSS can't phone home.
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data:",
    "font-src 'self'",
    "connect-src 'self'",
    `frame-src ${runner.source}`,
    "worker-src 'self'",
    "object-src 'none'",
    "base-uri 'none'",
    "form-action 'none'",
    "frame-ancestors 'none'",
  ].join('; ')
  return {
    navigationFallback: {
      rewrite: '/index.html',
      exclude: ['/assets/*', '/content/*', '/dotnet/*', '/*.{ico,png,svg,txt,json,webmanifest,js,css,wasm,map}'],
    },
    routes: CACHE_ROUTES,
    globalHeaders: {
      ...COMMON_HEADERS,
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
    mimeTypes: { '.wasm': 'application/wasm', '.json': 'application/json' },
  }
}
