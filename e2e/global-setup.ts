/**
 * e2e serves the production build. Refuse to test a build that is missing or
 * older than the source it came from: run `npm run build` first.
 */
import { readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'

const SOURCES = ['apps/web/src', 'apps/web/index.html', 'apps/runner/src', 'apps/runner/index.html', 'packages', 'challenges', 'scripts/swa-config.ts', 'scripts/seo-pages.ts']
const BUILDS = ['apps/web/dist/index.html', 'apps/runner/dist/index.html', 'apps/web/public/content/index.json']

function newest(path: string): number {
  const s = statSync(path)
  if (!s.isDirectory()) return s.mtimeMs
  let max = 0
  for (const entry of readdirSync(path)) {
    if (entry === 'node_modules' || entry === 'dist') continue
    max = Math.max(max, newest(join(path, entry)))
  }
  return max
}

export default function globalSetup() {
  const source = Math.max(...SOURCES.map(newest))
  for (const build of BUILDS) {
    let built: number
    try {
      built = statSync(build).mtimeMs
    } catch {
      throw new Error(`${build} is missing. Run \`npm run build\` before \`npm run e2e\`.`)
    }
    if (built < source) throw new Error(`${build} is older than the source. Run \`npm run build\` before \`npm run e2e\`.`)
  }
}
