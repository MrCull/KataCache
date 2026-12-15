/**
 * Smoke test for a deployed site: one challenge per runtime, solved with its
 * reference, on the real app and runner origins. CI runs it after each
 * production deploy (`npm run smoke`); set LIVE_URL to check another deploy.
 */
import { readFileSync } from 'node:fs'
import { expect, test } from '../e2e/fixtures.ts'
import { setCode } from '../e2e/helpers.ts'

const references = {
  javascript: readFileSync('challenges/algorithms/pair-sum/reference/solution.js', 'utf8'),
  csharp: readFileSync('challenges/algorithms/pair-sum/reference/solution.cs', 'utf8'),
}

// Stub Google Analytics, so smoke runs don't count as visits. The page still
// loads and calls gtag; its script is just empty.
test.beforeEach(async ({ page }) => {
  await page.route(/^https:\/\/([a-z0-9-]+\.)*(googletagmanager|google-analytics)\.com\//, (route) =>
    route.fulfill({ status: 200, contentType: 'text/javascript', body: '' }),
  )
})

for (const [language, reference] of Object.entries(references)) {
  test(`Pair sum's ${language} reference scores 100 on the live site`, async ({ page }) => {
    await page.goto(`/solve/pair-sum/${language}`)
    await expect(page.getByRole('heading', { name: 'Pair sum', level: 1 })).toBeVisible()
    await setCode(page, reference)
    await page.getByTestId('run-tests').click()
    // The first C# run downloads .NET and Roslyn.
    await expect(page.getByTestId('run-summary')).toContainText('Score 100', { timeout: 90_000 })
  })
}
