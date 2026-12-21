import { expect, test } from './fixtures.ts'
import { editorText } from './helpers.ts'

/**
 * Every page, in each browser, with the console and CSP trap on. What each page
 * shows is covered by component tests (docs/decisions/2026-12-14-component-tests.md);
 * this catches what only a real browser shows: a CSP violation, a console error,
 * or a page that fails to load from static hosting.
 */
const pages = [
  { path: '/', heading: 'Challenges' },
  { path: '/solve/pair-sum/javascript', heading: 'Pair sum' },
  { path: '/solve/highest-spending-customers/csharp', heading: 'Highest spending customers' },
  { path: '/progress', heading: 'Your progress' },
  { path: '/about', heading: 'About KataCache' },
  { path: '/licences', heading: 'Open-source licences' },
  { path: '/diagnostics', heading: 'Diagnostics' },
]

test('every page loads cleanly with a 200 and shows its heading', async ({ page }) => {
  for (const { path, heading } of pages) {
    expect((await page.goto(path))?.status(), path).toBe(200)
    if (path === '/') await page.getByRole('button', { name: 'Skip the tutorial' }).click()
    await expect(page.getByRole('heading', { name: heading, level: 1 }), path).toBeVisible()
    await expect(page.getByTestId('build-version'), path).toBeVisible()
  }
})

test('the catalogue\'s old address redirects to / for good, so search engines move it', async ({ page, request }) => {
  const old = await request.get('/challenges', { maxRedirects: 0 })
  expect(old.status()).toBe(301)
  expect(old.headers()['location']).toBe('/')
  await page.goto('/challenges')
  await expect(page).toHaveURL(/:\d+\/$/)
  await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href', 'https://kata-cache.com/')
})

test.describe('unknown addresses', () => {
  // The browser logs the page's own 404 as a console error. Only that one is allowed.
  test.use({ allowConsoleErrors: true })

  test('are real 404s, so search engines drop them, and still show the app', async ({ page }) => {
    const problems: string[] = []
    page.on('console', (m) => {
      if (m.type() !== 'error') return
      const ownStatus = m.text().includes('status of 404') && m.location().url === page.url()
      if (!ownStatus) problems.push(m.text())
    })
    page.on('pageerror', (e) => problems.push(e.message))
    for (const [path, heading] of [['/nope/at/all', 'Page not found'], ['/solve/no-such-challenge/javascript', 'Challenge not found']] as const) {
      expect((await page.goto(path))?.status(), path).toBe(404)
      await expect(page.getByRole('heading', { name: heading, level: 1 }), path).toBeVisible()
      await expect(page.getByTestId('build-version'), path).toBeVisible()
    }
    expect(problems).toEqual([])
  })
})

test.describe('without JavaScript, as most AI crawlers see it', () => {
  test.use({ javaScriptEnabled: false })

  test('a challenge page has its own title, canonical URL and problem statement', async ({ page }) => {
    await page.goto('/solve/pair-sum/csharp')
    await expect(page).toHaveTitle('Pair sum (two sum) in C# | KataCache')
    await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href', 'https://kata-cache.com/solve/pair-sum/csharp')
    await expect(page.getByRole('heading', { name: 'Pair sum', level: 1 })).toBeVisible()
    await page.getByRole('link', { name: 'Challenges' }).click()
    await expect(page.getByRole('link', { name: 'Pair sum', exact: true })).toBeVisible()
  })
})

// Layout shift is a Core Web Vitals score, and Google counts above 0.1 as poor.
// A challenge page once scored 0.93: the header and footer jumped as the page loaded.
test('a challenge page and the catalogue load without layout shift', async ({ page }) => {
  await page.addInitScript(() => {
    const w = window as unknown as { shift: number }
    w.shift = 0
    new PerformanceObserver((list) => {
      for (const e of list.getEntries() as unknown as { value: number; hadRecentInput: boolean }[]) if (!e.hadRecentInput) w.shift += e.value
    }).observe({ type: 'layout-shift', buffered: true })
  })
  for (const path of ['/solve/pair-sum/javascript', '/']) {
    await page.goto(path)
    await expect(page.getByTestId('build-version')).toBeAttached()
    await page.waitForTimeout(1500)
    expect(await page.evaluate(() => (window as unknown as { shift: number }).shift), path).toBeLessThan(0.1)
  }
})

test('Progress opens from an existing solve tab when a deployment replaces its assets', async ({ page }) => {
  await page.goto('/solve/pair-sum/javascript')
  const lines = page.getByTestId('code-editor').locator('.view-lines')
  await lines.click()
  await page.keyboard.press('Control+End')
  await page.keyboard.insertText('// keep my draft')
  // An old tab can still run the code it loaded, but its old asset URLs may now return 404.
  await page.route('**/assets/*.{js,css}', route => route.fulfill({ status: 404 }))
  await page.getByRole('link', { name: 'Progress', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Your progress' })).toBeVisible()
  await expect(page.getByTestId('in-progress')).toContainText('Pair sum')
})

test.describe('after a deployment', () => {
  // The browser logs the missing file as a console error.
  test.use({ allowConsoleErrors: true })

  test('a page the tab has not loaded yet opens afresh, and the draft is kept', async ({ page }) => {
    await page.goto('/solve/pair-sum/javascript')
    await page.getByTestId('code-editor').locator('.view-lines').click()
    await page.keyboard.press('Control+End')
    await page.keyboard.insertText('// keep my draft')
    // The old tab's About chunk is gone; the fresh page load gets the new one.
    await page.route('**/assets/AboutView-*.js', (route) => route.fulfill({ status: 404 }), { times: 1 })
    await page.getByTestId('about-link').click()
    await expect(page).toHaveURL(/\/about$/)
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    await page.goBack()
    await expect.poll(() => editorText(page)).toContain('// keep my draft')
  })
})
