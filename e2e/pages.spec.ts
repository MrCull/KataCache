import { expect, test } from './fixtures.ts'

/**
 * Every page, in each browser, with the console and CSP trap on. What each page
 * shows is covered by component tests (docs/decisions/2026-12-14-component-tests.md);
 * this catches what only a real browser shows: a CSP violation, a console error,
 * or a page that fails to load from static hosting.
 */
const pages = [
  { path: '/challenges', heading: 'Challenges' },
  { path: '/solve/pair-sum/javascript', heading: 'Pair sum' },
  { path: '/solve/highest-spending-customers/csharp', heading: 'Highest spending customers' },
  { path: '/progress', heading: 'Your progress' },
  { path: '/nope/at/all', heading: 'Page not found' },
]

test('every page loads cleanly and shows its heading', async ({ page }) => {
  for (const { path, heading } of pages) {
    await page.goto(path)
    await expect(page.getByRole('heading', { name: heading, level: 1 }), path).toBeVisible()
    await expect(page.getByTestId('build-version'), path).toBeVisible()
  }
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
