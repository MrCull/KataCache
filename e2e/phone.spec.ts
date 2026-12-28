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
  await editor.fill('  if (true) {')
  await editor.press('End')
  await editor.press('Enter')
  await expect(editor).toHaveValue('  if (true) {\n    ')
  await editor.fill(
    'export function pairSum(n, t) { for (let i = 0; i < n.length; i++) for (let j = i + 1; j < n.length; j++) if (n[i] + n[j] === t) return [i, j]; return [] }',
  )
  // Run and Submit sit in a bar fixed to the bottom of the screen, even after scrolling.
  await page.evaluate(() => scrollTo(0, document.body.scrollHeight))
  const viewport = page.viewportSize()!
  for (const id of ['run-tests', 'stop']) {
    const box = (await page.getByTestId(id).boundingBox())!
    expect(box.y + box.height).toBeGreaterThan(viewport.height - 80)
    expect(box.y + box.height).toBeLessThanOrEqual(viewport.height)
  }
  await page.getByTestId('run-tests').click()
  await expect(page.getByTestId('run-summary')).toContainText('Passed 10 of 10 tests')
  // The next choices take over until the learner edits again.
  const dialog = page.getByRole('dialog')
  await expect(dialog).toContainText('Challenge solved!')
  await dialog.getByRole('button', { name: 'Back to code' }).click()
  await expect(dialog).toHaveCount(0)
  await expect(page.getByTestId('next-challenge')).toBeInViewport()
  await expect(page.getByTestId('run-tests')).toBeHidden()
  await editor.fill((await editor.inputValue()) + ' ')
  await expect(page.getByTestId('run-tests')).toBeEnabled()
  const status = page.getByTestId('run-status')
  await expect(status).toContainText('Code changed')
  expect((await status.boundingBox())!.y).toBeGreaterThan(viewport.height - 140)
})

test('TypeScript runs on a phone, with its type errors', async ({ page, browserName }) => {
  test.skip(browserName === 'firefox', 'Firefox does not emulate mobile devices')
  await page.goto('/solve/pair-sum/typescript')
  await page.getByRole('button', { name: 'Start coding →' }).click()
  const editor = page.getByTestId('plain-editor')
  const solution = (result: string) =>
    `export function pairSum(n: number[], t: number): number[] { for (let i = 0; i < n.length; i++) for (let j = i + 1; j < n.length; j++) if (n[i]! + n[j]! === t) return ${result}; return [] }`
  await editor.fill(solution("['i', j]"))
  await page.getByTestId('run-tests').click()
  await expect(page.getByTestId('compile-errors')).toContainText("Type 'string' is not assignable to type 'number'")
  await editor.fill(solution('[i, j]'))
  await page.getByTestId('run-tests').click()
  await expect(page.getByTestId('run-summary')).toContainText('Passed 10 of 10 tests')
  // Types are marked by the same checker.
  await page.goto('/solve/pick-properties/typescript')
  await page.getByRole('button', { name: 'Start coding →' }).click()
  await editor.fill('export type MyPick<T, K extends keyof T> = { [P in K]: T[P] }')
  await page.getByTestId('run-tests').click()
  await expect(page.getByTestId('run-summary')).toContainText('Passed 10 of 10 tests')
})
