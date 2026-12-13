/**
 * Shared e2e fixtures. Every test fails on a console error, CSP violation or
 * uncaught exception in its page unless it opts out with
 * `test.use({ allowConsoleErrors: true })` (for tests that provoke them on purpose).
 */
import { test as base, expect } from '@playwright/test'

export { expect }

/**
 * Browser noise that isn't a defect. Keep each entry exact and explained.
 * - Firefox logs an aborted font download (NS_BINDING_ABORTED = 2152398850)
 *   when a reload or navigation cancels Monaco's icon font mid-download.
 */
const BENIGN = [
  /downloadable font: download failed .*status=2152398850/,
  // - Firefox under Playwright logs NS_BINDING_ABORTED from its own worker
  //   instrumentation (chrome://juggler) when a runner worker is terminated.
  /NS_BINDING_ABORTED.*chrome:\/\/juggler/,
]

export const test = base.extend<{ allowConsoleErrors: boolean; consoleGuard: void }>({
  allowConsoleErrors: [false, { option: true }],
  consoleGuard: [
    async ({ page, allowConsoleErrors }, use) => {
      const problems: string[] = []
      page.on('console', (m) => {
        if (m.type() === 'error' && !BENIGN.some((re) => re.test(m.text()))) problems.push(m.text())
      })
      page.on('pageerror', (e) => problems.push(e.message))
      await use()
      if (!allowConsoleErrors) expect(problems, 'console errors, CSP violations or uncaught exceptions').toEqual([])
    },
    { auto: true },
  ],
})
