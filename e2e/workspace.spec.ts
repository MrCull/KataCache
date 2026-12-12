import { readFileSync } from 'node:fs'
import { expect, test, type Page } from '@playwright/test'

const reference = readFileSync('challenges/algorithms/pair-sum/reference/solution.js', 'utf8')
const referenceTs = readFileSync('challenges/algorithms/pair-sum/reference/solution.ts', 'utf8')
const reusesIndex = readFileSync('challenges/algorithms/pair-sum/checks/wrong-reuses-index.js', 'utf8')

/**
 * Puts code in the editor the way a returning learner's work appears: as a
 * saved draft that loads with the page. (Synthetic paste and select-all differ
 * between Chromium, Firefox and WebKit; long typing triggers auto-closing.)
 */
async function setCode(page: Page, code: string) {
  const match = /\/solve\/([^/]+)\/([^/?#]+)/.exec(page.url())!
  await page.evaluate(
    ([challengeId, language, source]) =>
      new Promise<void>((resolve, reject) => {
        const open = indexedDB.open('practice')
        open.onerror = () => reject(open.error)
        open.onsuccess = () => {
          const tx = open.result.transaction('drafts', 'readwrite')
          tx.objectStore('drafts').put({ challengeId, revision: 1, language, source, editedUtc: new Date().toISOString() })
          tx.oncomplete = () => (open.result.close(), resolve())
          tx.onerror = () => reject(tx.error)
        }
      }),
    [match[1]!, match[2]!, code] as const,
  )
  await page.reload()
  await expect.poll(async () => (await editorText(page)).replace(/\s+/g, '')).toBe(code.replace(/\s+/g, ''))
}

async function editorText(page: Page) {
  // Monaco renders spaces as non-breaking spaces.
  return (await page.getByTestId('code-editor').locator('.view-lines').innerText()).replaceAll('\u00a0', ' ')
}

function watchConsole(page: Page) {
  const problems: string[] = []
  page.on('console', (m) => m.type() === 'error' && problems.push(m.text()))
  page.on('pageerror', (e) => problems.push(e.message))
  return problems
}

test('the catalogue finds Pair sum by its alias and shows an empty state', async ({ page }) => {
  await page.goto('/challenges')
  await page.getByTestId('catalogue-search').fill('two sum')
  await expect(page.getByRole('link', { name: 'Pair sum' })).toBeVisible()
  await expect(page).toHaveURL(/q=two\+sum|q=two%20sum/)
  await page.getByTestId('catalogue-search').fill('zzz-nothing')
  await expect(page.getByText('No challenges match these filters.')).toBeVisible()
  await page.getByRole('button', { name: 'Clear filters' }).click()
  await expect(page.getByRole('link', { name: 'Pair sum' })).toBeVisible()
})

test('a learner fails, fixes, submits, and finds their work after a refresh', async ({ page }) => {
  const problems = watchConsole(page)
  await page.goto('/solve/pair-sum/javascript')
  await expect(page.getByRole('heading', { name: 'Pair sum', level: 1 })).toBeVisible()
  await expect.poll(() => editorText(page)).toContain('export function pairSum(numbers, target)')

  // A plausible mistake: the "single" example catches index reuse.
  await setCode(page, reusesIndex)
  await page.getByTestId('run-examples').click()
  await expect(page.getByTestId('run-summary')).toContainText('Passed 1 of 2 examples')
  const single = page.getByTestId('case-single')
  await expect(single.getByTestId('expected')).toHaveText('[]')
  await expect(single.getByTestId('actual')).toHaveText('[0,0]')

  // Editing marks the old results as stale.
  await page.getByTestId('code-editor').locator('.view-lines').click()
  await page.keyboard.type(' ')
  await expect(page.getByTestId('stale-results')).toBeVisible()

  // Fix and submit the full suite.
  await setCode(page, reference)
  await expect(page.getByTestId('save-state')).toHaveText('Saved on this device')
  await page.getByTestId('submit').click()
  await expect(page.getByTestId('run-summary')).toContainText('Passed 10 of 10 tests')
  await expect(page.getByTestId('run-summary')).toContainText('Score 100')
  await expect(page.getByTestId('best-score')).toHaveText('Best: 100')

  // Typing autosaves; a refresh keeps the draft and the best score.
  await page.getByTestId('code-editor').locator('.view-line').last().click()
  await page.keyboard.press('End')
  await page.keyboard.type('// mine')
  await expect(page.getByTestId('save-state')).toHaveText('Saved on this device')
  await page.reload()
  await expect.poll(() => editorText(page)).toContain('// mine')
  await expect.poll(() => editorText(page)).toContain('next.set(numbers[i], i)')
  await expect(page.getByTestId('best-score')).toHaveText('Best: 100')

  await page.goto('/challenges')
  await expect(page.getByTestId('status-pair-sum')).toHaveText('Solved · best 100')
  expect(problems, 'no CSP violations or script errors').toEqual([])
})

test('Stop ends an infinite loop, keeps the code, and the next run works', async ({ page }) => {
  await page.goto('/solve/pair-sum/javascript')
  await expect.poll(() => editorText(page)).toContain('export function pairSum')
  await setCode(page, 'export function pairSum(numbers, target) {\nwhile (true) {}\n}')
  await page.getByTestId('submit').click()
  await expect(page.getByTestId('stop')).toBeEnabled()
  await page.getByTestId('stop').click()
  await expect(page.getByTestId('run-cancelled')).toBeVisible({ timeout: 5000 })
  await expect(page.getByTestId('submit')).toBeEnabled()
  await expect.poll(() => editorText(page)).toContain('while (true)')
  await expect(page.locator('[data-testid="best-score"]')).toHaveCount(0)

  await setCode(page, reference)
  await page.getByTestId('run-examples').click()
  await expect(page.getByTestId('run-summary')).toContainText('Passed 2 of 2 examples')
})

test('TypeScript errors are shown with their line and nothing runs', async ({ page }) => {
  await page.goto('/solve/pair-sum/typescript')
  await expect.poll(() => editorText(page)).toContain('export function pairSum(numbers: number[], target: number): number[]')
  await setCode(page, 'export function pairSum(numbers: number[], target: number): number[] {\n  const total: number = "ten"\n  return []\n}')
  await page.getByTestId('run-examples').click()
  const errors = page.getByTestId('compile-errors')
  await expect(errors).toContainText('nothing ran')
  await expect(errors.getByRole('button', { name: 'Line 2' })).toBeVisible()
  await expect(errors).toContainText('not assignable')

  await setCode(page, referenceTs)
  await page.getByTestId('run-examples').click()
  await expect(page.getByTestId('run-summary')).toContainText('Passed 2 of 2 examples')
})

test('typing a dot suggests members and narrows as you type', async ({ page }) => {
  await page.goto('/solve/pair-sum/typescript')
  await expect.poll(() => editorText(page)).toContain('// Your code here')
  await setCode(page, 'export function pairSum(numbers: number[], target: number): number[] {\n  return numbers')
  await page.getByTestId('code-editor').locator('.view-line').last().click()
  await page.keyboard.press('End')
  await page.keyboard.type('.ma')
  const suggest = page.locator('.suggest-widget')
  await expect(suggest).toBeVisible({ timeout: 15_000 })
  // Row labels, not accessible names: WebKit names the rows differently.
  const label = (name: string) => suggest.locator('.monaco-list-row .label-name', { hasText: new RegExp(`^${name}$`) })
  await expect(label('map')).toBeVisible()
  // Narrowed by the typed prefix: unrelated members are gone.
  await expect(label('filter')).toHaveCount(0)
})

test('C# is listed but explained as coming soon', async ({ page }) => {
  await page.goto('/solve/pair-sum/csharp')
  await expect(page.getByTestId('language-coming')).toContainText('C# support is on its way')
  await expect(page.getByRole('heading', { name: 'Pair sum', level: 1 })).toBeVisible()
})
