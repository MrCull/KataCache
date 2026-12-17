import { readFileSync } from 'node:fs'
import { expect, test } from './fixtures.ts'
import { setCode } from './helpers.ts'

const reference = readFileSync('challenges/algorithms/pair-sum/reference/solution.js', 'utf8')

/**
 * The desktop journey through the Flex 2 design, end to end in a real browser.
 * Each piece is also covered by component tests; this proves they work together
 * with Monaco, the runner and IndexedDB (docs/decisions/2026-12-14-component-tests.md).
 */
test('pick a language, use a hint, solve, and see the tag, the streak and the theme stick', async ({ page }) => {
  await page.goto('/challenges')
  await page.getByRole('button', { name: 'Skip introduction' }).click()
  // A first visit asks for a language before anything else; the answer then sits in the language bar.
  await expect(page.getByRole('heading', { name: 'Which language do you want to practise?' })).toBeVisible()
  await page.getByRole('radiogroup', { name: "Language you're practising" }).getByRole('radio', { name: 'TypeScript' }).click()
  await page.getByRole('radiogroup', { name: "Language you're practising" }).getByRole('radio', { name: 'JavaScript' }).click()
  await expect(page.getByTestId('welcome')).toHaveCount(0)
  await expect(page.getByTestId('day-streak')).toHaveAccessibleName('Day streak: 0 days')
  await page.getByRole('link', { name: 'Pair sum' }).click()
  await expect(page).toHaveURL(/\/solve\/pair-sum\/javascript$/)

  await page.getByRole('tab', { name: 'Hints' }).click()
  await page.getByTestId('next-hint').click()
  await expect(page.getByTestId('hints').getByRole('listitem')).toHaveCount(1)

  await setCode(page, reference)
  await page.getByTestId('run-tests').click()
  await expect(page.getByTestId('completion')).toContainText('Challenge solved!')
  await expect(page.getByTestId('completion').getByTestId('tag-hint')).toHaveText('Hint used')
  await expect(page.getByTestId('day-streak')).toHaveAccessibleName('Day streak: 1 day')

  // Studying the reference after solving adds no tag.
  await page.getByRole('button', { name: 'Back to code' }).click()
  await page.getByTestId('compare-reference').click()
  await expect(page.getByTestId('reference')).toContainText('export function pairSum')

  await page.getByRole('link', { name: 'Challenges', exact: true }).click()
  const card = page.getByTestId('challenge-pair-sum')
  await expect(card.getByTestId('tag-hint')).toBeVisible()
  await expect(card.getByTestId('tag-solution')).toHaveCount(0)
  await expect(page.getByTestId('status-pair-sum')).toHaveText('Solved')

  const before = await page.evaluate(() => document.documentElement.dataset.theme)
  const after = before === 'dark' ? 'light' : 'dark'
  await page.getByTestId('theme-toggle').click()
  await expect(page.locator('html')).toHaveAttribute('data-theme', after)
  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('data-theme', after)
  await expect(page.getByTestId('continue')).toHaveText('Continue: Pair sum')
})
