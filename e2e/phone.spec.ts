import { devices } from '@playwright/test'
import { expect, test } from './fixtures.ts'

test.use({ viewport: devices['Pixel 7'].viewport, hasTouch: true, isMobile: devices['Pixel 7'].isMobile })

test('on a phone the problem comes first, then a plain editor that runs code', async ({ page, browserName }) => {
  test.skip(browserName === 'firefox', 'Firefox does not emulate mobile devices')
  await page.goto('/solve/pair-sum/javascript')
  await expect(page.getByRole('region', { name: 'Problem' })).toBeVisible()
  await expect(page.getByRole('region', { name: 'Code' })).toBeHidden()
  await page.getByRole('button', { name: 'Start coding →' }).click()
  const editor = page.getByTestId('plain-editor')
  await expect(editor).toBeVisible()
  await editor.fill(
    'export function pairSum(n, t) { for (let i = 0; i < n.length; i++) for (let j = i + 1; j < n.length; j++) if (n[i] + n[j] === t) return [i, j]; return [] }',
  )
  // Run and Submit sit in a bar fixed to the bottom of the screen, even after scrolling.
  await page.evaluate(() => scrollTo(0, document.body.scrollHeight))
  const viewport = page.viewportSize()!
  for (const id of ['run-examples', 'submit']) {
    const box = (await page.getByTestId(id).boundingBox())!
    expect(box.y + box.height).toBeGreaterThan(viewport.height - 80)
    expect(box.y + box.height).toBeLessThanOrEqual(viewport.height)
  }
  await page.getByTestId('run-examples').click()
  await expect(page.getByTestId('run-summary')).toContainText('Passed 2 of 2 examples')
})

test('on a phone the Add using menu writes the using into the plain editor', async ({ page, browserName }) => {
  test.skip(browserName === 'firefox', 'Firefox does not emulate mobile devices')
  await page.goto('/solve/pair-sum/csharp')
  await page.getByRole('button', { name: 'Start coding →' }).click()
  const editor = page.getByTestId('plain-editor')
  await expect(editor).toHaveValue(/^using System;\n\npublic int\[\] PairSum/)
  await page.getByTestId('namespace-menu').getByText('Add using').click()
  await page.getByTestId('add-using-System.Collections.Generic').click()
  await expect(editor).toHaveValue(/^using System;\nusing System\.Collections\.Generic;\n\npublic int\[\] PairSum/)
})
