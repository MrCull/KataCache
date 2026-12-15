import type { Plugin } from 'vite'
import { CLOUDFLARE_BEACON } from './swa-config.ts'

/** Cloudflare Web Analytics site tokens are 32 hex characters. Anything else is refused, so nothing odd reaches the page. */
export function parseBeaconToken(raw: string | undefined): string | undefined {
  const token = raw?.trim()
  if (!token) return undefined
  if (!/^[0-9a-f]{32}$/.test(token)) throw new Error('CF_BEACON_TOKEN must be a 32-character hex Cloudflare Web Analytics token')
  return token
}

/** The beacon tag. Single-page navigations are counted by the beacon itself (`spa` is on by default). */
export function beaconTag(token: string): string {
  return `<script defer src="${CLOUDFLARE_BEACON.script}" data-cf-beacon='${JSON.stringify({ token })}'></script>`
}

/** Vite plugin: adds the Cloudflare Web Analytics beacon to the app's index.html in production builds, when a token is set. */
export function cloudflareBeacon(token: string | undefined): Plugin {
  return {
    name: 'cloudflare-beacon',
    apply: 'build',
    transformIndexHtml(html) {
      return token ? html.replace('</head>', `    ${beaconTag(token)}\n  </head>`) : html
    },
  }
}
