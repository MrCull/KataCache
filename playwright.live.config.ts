import { defineConfig, devices } from '@playwright/test'

/**
 * Smoke test against a deployed site (e2e-live/). Defaults to production;
 * LIVE_URL points it at another deploy, such as a PR preview.
 */
export default defineConfig({
  testDir: 'e2e-live',
  retries: process.env.CI ? 2 : 0,
  reporter: process.env.CI ? [['github'], ['list']] : 'list',
  use: { baseURL: process.env.LIVE_URL ?? 'https://kata-cache.com', trace: 'retain-on-failure' },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'], ...(process.env.PW_CHANNEL ? { channel: process.env.PW_CHANNEL } : {}) },
    },
  ],
})
