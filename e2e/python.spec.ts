/**
 * Python end to end: the runner loads Pyodide from its own origin under the
 * deployed CSP, reports a syntax error before running anything, stops a loop
 * that never ends, and drives a class through its calls.
 */
import { readFileSync } from 'node:fs'
import { expect, test } from './fixtures.ts'
import { editorText, setCode } from './helpers.ts'

test.describe('Python', () => {
  test('loads Python, shows real results for the starter, reports mistakes and passes the reference', async ({ page }) => {
    test.setTimeout(120_000)
    await page.goto('/solve/pair-sum/python')
    await expect.poll(() => editorText(page)).toContain('def pair_sum(numbers: list[int], target: int) -> list[int]:')
    await page.getByTestId('run-tests').click()
    await expect(page.getByTestId('run-summary')).toContainText('of 10 tests', { timeout: 60_000 })
    await expect(page.getByTestId('starter-unscored')).toBeVisible()

    await setCode(page, 'def pair_sum(numbers, target)\n    return []\n')
    await page.getByTestId('run-tests').click()
    await expect(page.getByTestId('compile-errors')).toContainText('SyntaxError', { timeout: 60_000 })

    await setCode(page, 'def pair_sum(numbers, target):\n    while True:\n        pass\n')
    await page.getByTestId('run-tests').click()
    await expect(page.getByTestId('run-summary')).toContainText('0 of 10', { timeout: 60_000 })
    await expect(page.getByTestId('case-usual')).toContainText('Time limit reached')

    await setCode(page, readFileSync('challenges/algorithms/pair-sum/reference/solution.py', 'utf8'))
    await page.getByTestId('run-tests').click()
    await expect(page.getByTestId('run-summary')).toContainText('Score 100', { timeout: 60_000 })
  })

  test('drives a class with snake_case methods and names its calls as Python does', async ({ page }) => {
    test.setTimeout(120_000)
    await page.goto('/solve/prefix-dictionary/python')
    await expect.poll(() => editorText(page)).toContain('def add(self, word: str) -> None:')
    await setCode(page, readFileSync('challenges/algorithms/prefix-dictionary/reference/solution.py', 'utf8').replace('return self.find(prefix) is not None', 'return False'))
    await page.getByTestId('run-tests').click()
    await expect(page.getByTestId('run-summary')).not.toContainText('Score 100', { timeout: 60_000 })
    await expect(page.getByTestId('failed-call').first()).toContainText('has_prefix(')

    await setCode(page, readFileSync('challenges/algorithms/prefix-dictionary/reference/solution.py', 'utf8'))
    await page.getByTestId('run-tests').click()
    await expect(page.getByTestId('run-summary')).toContainText('Score 100', { timeout: 60_000 })
  })
})
