import { join } from 'node:path'
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { emitSwaConfig } from '../../scripts/emit-swa-config.ts'
import { webConfig } from '../../scripts/swa-config.ts'
import { cloudflareBeacon, parseBeaconToken } from '../../scripts/cloudflare-beacon.ts'
import { parseMeasurementId } from '../../scripts/google-analytics.ts'
import { parseOriginRule } from '../../packages/contracts/src/origins.ts'
import { seoPagesPlugin } from '../../scripts/seo-pages.ts'
import { licencesPlugin } from '../../scripts/licences.ts'
import { javaApiPlugin } from '../../scripts/java-api.ts'

// Exact origin of the runner site. Defaults suit local development and the
// e2e harness, which serve the app on localhost:5173 and the runner on
// 127.0.0.1:5174 (two distinct origins and sites).
const runnerOrigin = process.env.RUNNER_ORIGIN ?? 'http://127.0.0.1:5174'
if (parseOriginRule(runnerOrigin).wildcard) throw new Error('RUNNER_ORIGIN must be exact')

// Cloudflare Web Analytics, production only (docs/decisions/2026-12-15-runner-subdomain-and-analytics.md).
// Unset in development, e2e and previews, so nothing is sent from them.
const beaconToken = parseBeaconToken(process.env.CF_BEACON_TOKEN)
// Google Analytics 4, production only (docs/decisions/2026-12-15-google-analytics.md).
const gaId = parseMeasurementId(process.env.GA_MEASUREMENT_ID)

export default defineConfig({
  define: {
    __RUNNER_ORIGIN__: JSON.stringify(runnerOrigin),
    __APP_BUILD__: JSON.stringify(process.env.BUILD_ID ?? 'dev'),
    __APP_BUILT_AT__: JSON.stringify(new Date().toISOString()),
    __GA_ID__: JSON.stringify(gaId ?? ''),
  },
  build: { target: 'es2023', sourcemap: true },
  plugins: [
    vue(),
    cloudflareBeacon(beaconToken),
    // Static pages, sitemap, robots.txt and llms.txt for crawlers (docs/decisions/2026-12-17-search-visibility.md).
    seoPagesPlugin(),
    // The open-source licences page's data (docs/decisions/2026-12-17-sql-python-java.md).
    licencesPlugin(),
    // What the Java editor suggests (docs/decisions/2026-12-22-java-completion.md).
    javaApiPlugin(join(import.meta.dirname, '../runner')),
    emitSwaConfig(() => webConfig({ runnerOrigin, analytics: beaconToken !== undefined, google: gaId !== undefined })),
  ],
})
