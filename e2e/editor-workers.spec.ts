import { expect, test } from './fixtures.ts'

// Monaco's TypeScript worker script, as built by Vite.
const TS_WORKER = /\/assets\/ts\.worker-[^/]+\.js$/

test('a refresh while the editor worker is still loading raises no error', async ({ page }) => {
  // Hold the worker script so the refresh always cancels its load. WebKit then
  // fires `error` on the worker, which used to surface as an uncaught "[object Event]".
  let requested!: () => void
  const workerRequested = new Promise<void>((resolve) => (requested = resolve))
  await page.route(TS_WORKER, () => requested())
  await page.goto('/solve/pair-sum/typescript')
  await workerRequested
  await page.reload()
  await expect(page.getByRole('radiogroup', { name: 'Language' }).getByRole('radio', { name: 'TypeScript' })).toBeChecked()
  await page.unrouteAll({ behavior: 'ignoreErrors' })
})

test.describe('a worker that fails to load', () => {
  // The failure is provoked on purpose; this test checks how it is reported.
  test.use({ allowConsoleErrors: true })

  test('is reported by name, not as a raw event', async ({ page }) => {
    const reported: string[] = []
    page.on('console', (m) => m.type() === 'error' && reported.push(m.text()))
    page.on('pageerror', (e) => reported.push(`uncaught: ${e.message}`))
    await page.route(TS_WORKER, (route) => route.abort())
    await page.goto('/solve/pair-sum/typescript')
    await expect.poll(() => reported.join('\n')).toContain('Editor worker failed (typescript)')
    expect(reported.filter((r) => r.startsWith('uncaught:'))).toEqual([])
  })
})
