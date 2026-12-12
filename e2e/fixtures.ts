/**
 * Shared e2e fixtures. Every test fails on a console error, CSP violation or
 * uncaught exception in its page unless it opts out with
 * `test.use({ allowConsoleErrors: true })` (for tests that provoke them on purpose).
 */
import { test as base, expect } from '@playwright/test'

export { expect }

export const test = base.extend<{ allowConsoleErrors: boolean; consoleGuard: void }>({
  allowConsoleErrors: [false, { option: true }],
  consoleGuard: [
    async ({ page, allowConsoleErrors }, use) => {
      const problems: string[] = []
      page.on('console', (m) => {
        if (m.type() === 'error') problems.push(m.text())
      })
      page.on('pageerror', (e) => problems.push(e.message))
      await use()
      if (!allowConsoleErrors) expect(problems, 'console errors, CSP violations or uncaught exceptions').toEqual([])
    },
    { auto: true },
  ],
})
