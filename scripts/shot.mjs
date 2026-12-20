#!/usr/bin/env node
/**
 * Screenshots pages of the build, to see a UI change or attach it to a PR.
 * Serves the build itself (as `npm run serve` does) unless something already
 * answers on localhost:5173, and stops it again afterwards.
 *
 *   npm run shot -- /solve/pair-sum/javascript              # 1280x800 at 2x
 *   npm run shot -- / /progress --phone --dark              # iPhone 13, dark theme
 *   npm run shot -- /solve/pair-sum/python --both --element .code-footer
 *
 * Prints each file it writes (default folder /tmp/shots). For clicks or seeded
 * state, copy this file into tmp/ (gitignored) and edit it there: an ES module
 * outside the repo can't import playwright.
 */
import { spawn } from 'node:child_process'
import { existsSync, mkdirSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { parseArgs } from 'node:util'
import { chromium, devices } from '@playwright/test'

const APP = 'http://localhost:5173'
const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    phone: { type: 'boolean', default: false },
    both: { type: 'boolean', default: false },
    dark: { type: 'boolean', default: false },
    full: { type: 'boolean', default: false },
    element: { type: 'string' },
    out: { type: 'string', default: '/tmp/shots' },
  },
})
if (!positionals.length) {
  console.error('Usage: npm run shot -- <path>... [--phone | --both] [--dark] [--full] [--element <css>] [--out <dir>]')
  process.exit(2)
}

const repo = resolve(import.meta.dirname, '..')
const up = () => fetch(APP).then(() => true, () => false)
let server = null
if (!(await up())) {
  if (!existsSync(join(repo, 'apps/web/dist/index.html'))) {
    console.error('No build to serve: run `npm run build` first.')
    process.exit(1)
  }
  server = spawn(process.execPath, [join(repo, 'scripts/serve.mjs')], { cwd: repo, stdio: ['ignore', 'ignore', 'inherit'] })
  for (let i = 0; i < 50 && !(await up()); i++) {
    if (server.exitCode !== null) process.exit(server.exitCode || 1)
    await new Promise((r) => setTimeout(r, 200))
  }
}

const sizes = [
  ...(values.phone ? [] : [['wide', { viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2 }]]),
  ...(values.phone || values.both ? [['phone', devices['iPhone 13']]] : []),
]
mkdirSync(values.out, { recursive: true })
// Playwright's own browser when it's installed, else the installed Chrome (as PW_CHANNEL=chrome does for e2e).
const launch = (channel) => chromium.launch(channel ? { channel } : {})
let browser = null
try {
  browser = await launch(process.env.PW_CHANNEL).catch((e) => {
    if (process.env.PW_CHANNEL || !/Executable doesn't exist/.test(e.message)) throw e
    return launch('chrome')
  })
  for (const path of positionals) {
    const slug = path.replace(/^\/+|\/+$/g, '').replace(/[^\w-]+/g, '-') || 'home'
    for (const [size, options] of sizes) {
      const context = await browser.newContext(options)
      // The site starts light; dark is the learner's stored choice (apps/web/src/theme.ts).
      if (values.dark) await context.addInitScript(() => localStorage.setItem('kc-theme', 'dark'))
      const page = await context.newPage()
      await page.goto(APP + path)
      await page.waitForLoadState('networkidle').catch(() => {})
      const file = join(values.out, `${slug}${values.dark ? '-dark' : ''}-${size}.png`)
      if (values.element) {
        const target = page.locator(values.element).first()
        await target.scrollIntoViewIfNeeded()
        await target.screenshot({ path: file })
      } else {
        await page.screenshot({ path: file, fullPage: values.full })
      }
      console.log(file)
      await context.close()
    }
  }
} finally {
  await browser?.close()
  server?.kill()
}
