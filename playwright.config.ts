import { defineConfig, devices } from '@playwright/test'
import { APP } from './e2e/origins.ts'

/**
 * End-to-end tests run against the production build, served with the same
 * headers Azure Static Web Apps will send (see scripts/serve-dist.mjs).
 *
 *   app      http://localhost:5173   (apps/web/dist)
 *   runner   http://127.0.0.1:5174   (apps/runner/dist) — a different site
 *   stranger http://localhost:5175   (e2e/fixtures/attacker)
 *
 * Run `npm run build` first.
 */

const serve = (root: string, port: number, host: string) => ({
  command: `node scripts/serve-dist.mjs --root ${root} --port ${port} --host ${host}`,
  url: `http://${host}:${port}/`,
  reuseExistingServer: false,
  timeout: 15_000,
})

export default defineConfig({
  testDir: 'e2e',
  globalSetup: './e2e/global-setup.ts',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  // CI runs one browser per 4-vCPU runner; Playwright's default (half the cores) left two idle.
  workers: process.env.CI ? 4 : undefined,
  reporter: process.env.CI ? [['github'], ['list']] : 'list',
  use: { baseURL: APP, trace: 'retain-on-failure' },
  projects: [
    {
      name: 'chromium',
      // PW_CHANNEL=chrome uses an installed Google Chrome instead of Playwright's Chromium.
      use: { ...devices['Desktop Chrome'], ...(process.env.PW_CHANNEL ? { channel: process.env.PW_CHANNEL } : {}) },
    },
    { name: 'firefox', use: { ...devices['Desktop Firefox'] } },
    { name: 'webkit', use: { ...devices['Desktop Safari'] } },
  ],
  webServer: [
    serve('apps/web/dist', 5173, 'localhost'),
    serve('apps/runner/dist', 5174, '127.0.0.1'),
    serve('e2e/fixtures/attacker', 5175, 'localhost'),
  ],
})
