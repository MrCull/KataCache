/**
 * Types challenges are marked by the TypeScript worker in the app, not the
 * runner, so every one goes through the workspace: its reference passes, and
 * its starter runs and fails.
 */
import { resolve } from 'node:path'
import { loadAll } from '../packages/content/src/load.ts'
import { expect, test } from './fixtures.ts'
import { setCode } from './helpers.ts'

const { challenges } = await loadAll(resolve('challenges'))

for (const { meta, cases, references } of challenges.filter((c) => c.meta.entry.kind === 'types')) {
  test(`${meta.id}: the starter fails and the reference passes in the editor's own checker`, async ({ page }) => {
    await page.goto(`/solve/${meta.id}/typescript`)
    await expect(page.getByTestId('code-editor').locator('.view-lines')).toBeVisible()
    const summary = page.getByTestId('run-summary')
    await page.getByTestId('run-tests').click()
    await expect(summary).toContainText(`of ${cases.length} tests`)
    await expect(summary).not.toContainText(`Passed ${cases.length} of`)
    await setCode(page, references.typescript!, meta.revision)
    await page.getByTestId('run-tests').click()
    await expect(summary).toContainText(`Passed ${cases.length} of ${cases.length} tests`)
  })
}

test('a wrong type shows what it came to, and a banned built-in is refused', async ({ page }) => {
  await page.goto('/solve/pick-properties/typescript')
  await expect(page.getByTestId('code-editor').locator('.view-lines')).toBeVisible()
  await setCode(page, 'export type MyPick<T, K extends keyof T> = { [P in keyof T]: T[P] }\n')
  await page.getByTestId('run-tests').click()
  const failed = page.getByTestId('case-one-property')
  await expect(failed.getByTestId('test-code')).toHaveText("MyPick<{ id: number; name: string }, 'id'>")
  await expect(failed.getByTestId('expected')).toHaveText('{ id: number }')
  await expect(failed.getByTestId('actual')).toHaveText('{ id: number; name: string }')
  await setCode(page, 'export type MyPick<T, K extends keyof T> = Pick<T, K>\n')
  await page.getByTestId('run-tests').click()
  await expect(page.getByTestId('compile-errors')).toContainText('write Pick yourself')
})
