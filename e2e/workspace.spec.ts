import { existsSync, readFileSync } from 'node:fs'
import { expect, test } from './fixtures.ts'
import { editorText, setCode } from './helpers.ts'

const reference = readFileSync('challenges/algorithms/pair-sum/reference/solution.js', 'utf8')
const referenceTs = readFileSync('challenges/algorithms/pair-sum/reference/solution.ts', 'utf8')
const referenceCs = readFileSync('challenges/algorithms/pair-sum/reference/solution.cs', 'utf8')
const reusesIndex = readFileSync('challenges/algorithms/pair-sum/checks/wrong-reuses-index.js', 'utf8')


test('the catalogue finds Pair sum by its alias and shows an empty state', async ({ page }) => {
  await page.goto('/challenges')
  await page.getByTestId('catalogue-search').fill('two sum')
  await expect(page.getByRole('link', { name: 'Pair sum' })).toBeVisible()
  await expect(page).toHaveURL(/q=two\+sum|q=two%20sum/)
  await page.getByTestId('catalogue-search').fill('zzz-nothing')
  await expect(page.getByText('No challenges match these filters.')).toBeVisible()
  await page.getByRole('button', { name: 'Clear filters' }).click()
  await expect(page.getByRole('link', { name: 'Pair sum' })).toBeVisible()
  // A first visit opens challenges in JavaScript.
  await expect(page.getByRole('link', { name: 'Pair sum' })).toHaveAttribute('href', '/solve/pair-sum/javascript')
})

test('every page shows which build is running', async ({ page }) => {
  await page.goto('/challenges')
  await expect(page.getByTestId('build-version')).toHaveText(/^\S{1,7} · \d{4}-\d{2}-\d{2} \d{2}:\d{2} UTC$/)
})

test('the catalogue offers Language before Difficulty, and a language filter hides each card\'s languages', async ({ page }) => {
  await page.goto('/challenges')
  const filters = page.getByRole('search').getByRole('combobox')
  await expect(filters.nth(0)).toHaveAccessibleName('Language')
  await expect(filters.nth(1)).toHaveAccessibleName('Difficulty')
  const card = page.getByRole('listitem').filter({ has: page.getByRole('link', { name: 'Pair sum' }) })
  await expect(card).toContainText('C# / JavaScript / TypeScript')
  await page.getByRole('combobox', { name: 'Language' }).selectOption('csharp')
  await expect(page).toHaveURL(/lang=csharp/)
  await expect(card).toBeVisible()
  await expect(card).not.toContainText('JavaScript')
})

test('a learner fails, fixes, submits, and finds their work after a refresh', async ({ page }) => {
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
  await expect(page.getByTestId('completion')).toContainText('Solved!')
  await expect(page.getByTestId('solve-runs')).toHaveText('1')
  await expect(page.getByTestId('solve-submits')).toHaveText('1')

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
})

test('solving shows the stats and Next challenge opens the next one in the same language', async ({ page }) => {
  await page.goto('/solve/pair-sum/javascript')
  await setCode(page, reference)
  await page.getByTestId('submit').click()
  await expect(page.getByTestId('completion')).toBeVisible()
  await expect(page.getByTestId('solve-time')).toHaveText(/\d+ s|\d+ min/)

  // Submitting the solved code again shows the same solve, not a new (faster) one.
  await page.getByTestId('submit').click()
  await expect(page.getByTestId('completion')).toContainText('Solved again')
  await expect(page.getByTestId('solve-submits')).toHaveText('1')

  const next = page.getByTestId('next-challenge')
  const href = await next.getAttribute('href')
  expect(href).toMatch(/^\/solve\/(?!pair-sum\/)[^/]+\/javascript$/)
  await next.click()
  await expect(page).toHaveURL(href!)
  await expect(page.getByTestId('completion')).toHaveCount(0)
})

test('the editor stays put while the save status changes', async ({ page }) => {
  // The status flips between "Saving…" and "Saved on this device" as you type.
  // It must not change the toolbar's height and push the editor up or down.
  // Desktop, narrow and phone widths.
  for (const width of [1440, 1280, 1100, 760, 400]) {
    await page.setViewportSize({ width, height: 800 })
    await page.goto('/solve/pair-sum/javascript')
    if (width <= 900) await page.getByRole('button', { name: 'Start coding →' }).click()
    await expect.poll(() => editorText(page)).toContain('export function pairSum')
    const editor = page.getByTestId('code-editor')
    await page.evaluate(() => {
      const w = window as unknown as { tops: Set<number> }
      w.tops = new Set()
      const el = document.querySelector('[data-testid="code-editor"]')!
      const sample = () => {
        w.tops.add(Math.round(el.getBoundingClientRect().top + window.scrollY))
        requestAnimationFrame(sample)
      }
      sample()
    })
    await editor.locator('.view-line').last().click()
    await page.keyboard.press('End')
    await page.keyboard.type('// a')
    await expect(page.getByTestId('save-state')).toHaveText('Saving…')
    await expect(page.getByTestId('save-state')).toHaveText('Saved on this device')
    await page.keyboard.type('b')
    await expect(page.getByTestId('save-state')).toHaveText('Saved on this device')
    const tops = await page.evaluate(() => [...(window as unknown as { tops: Set<number> }).tops])
    expect(tops, `editor moved at ${width}px wide`).toHaveLength(1)
  }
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

test('helper classes are known to the editor: TreeNode members complete', async ({ page }) => {
  await page.goto('/solve/tree-depth/typescript')
  await expect.poll(() => editorText(page)).toContain('export function treeDepth(root: TreeNode | null): number')
  await setCode(page, 'export function treeDepth(root: TreeNode | null): number {\n  if (root === null) return 0\n  return root')
  await page.getByTestId('code-editor').locator('.view-line').last().click()
  await page.keyboard.press('End')
  await page.keyboard.type('.le')
  const suggest = page.locator('.suggest-widget')
  await expect(suggest).toBeVisible({ timeout: 15_000 })
  await expect(suggest.locator('.monaco-list-row .label-name', { hasText: /^left$/ })).toBeVisible()
})

test('C# compile errors are shown on the learner’s line, then the reference passes', async ({ page }) => {
  test.skip(!existsSync('apps/runner/dist/dotnet/_framework/dotnet.js') && !process.env.REQUIRE_CSHARP, 'Runner built without .NET.')
  await page.goto('/solve/pair-sum/csharp')
  await expect.poll(() => editorText(page)).toContain('public int[] PairSum(int[] numbers, int target)')
  await setCode(page, 'public int[] PairSum(int[] numbers, int target)\n{\n    int total = "ten";\n    return [];\n}')
  await page.getByTestId('run-examples').click()
  const errors = page.getByTestId('compile-errors')
  await expect(errors).toContainText('nothing ran', { timeout: 60_000 })
  await expect(errors.getByRole('button', { name: 'Line 3' })).toBeVisible()
  await expect(errors).toContainText('CS0029')

  await setCode(page, referenceCs)
  await page.getByTestId('submit').click()
  await expect(page.getByTestId('run-summary')).toContainText('Score 100', { timeout: 60_000 })
})

test('the function style toggle switches between a function and an arrow function', async ({ page }) => {
  await page.goto('/solve/pair-sum/typescript')
  const asFunction = page.getByTestId('function-style-standard')
  const asArrow = page.getByTestId('function-style-arrow')
  await expect(asFunction).toHaveAttribute('aria-pressed', 'true')

  // An untouched starter swaps for the other starter, and the choice is remembered.
  await asArrow.click()
  await expect.poll(() => editorText(page)).toContain('export const pairSum = (numbers: number[], target: number): number[] => {')
  await expect(asArrow).toHaveAttribute('aria-pressed', 'true')
  page.once('dialog', (d) => void d.accept())
  await page.getByRole('button', { name: 'Reset' }).click()
  await expect.poll(() => editorText(page)).toContain('export const pairSum = (')

  // A working solution converts in place and still passes.
  await setCode(page, referenceTs)
  await expect(asFunction).toHaveAttribute('aria-pressed', 'true')
  await asArrow.click()
  await expect.poll(() => editorText(page)).toContain('export const pairSum = (numbers: number[], target: number): number[] => {')
  await expect.poll(() => editorText(page)).toContain('const next = new Map<number, number>()')
  await page.getByTestId('submit').click()
  await expect(page.getByTestId('run-summary')).toContainText('Score 100')

  // Code that can't be converted safely is only replaced if the learner agrees.
  const expressionBody = 'export const pairSum = (numbers: number[], target: number): number[] => [numbers.length, target]\n'
  await setCode(page, expressionBody)
  let asked = ''
  page.once('dialog', (d) => ((asked = d.message()), void d.dismiss()))
  await asFunction.click()
  await expect.poll(() => asked).toContain('can’t be converted')
  await expect.poll(() => editorText(page)).toContain('=> [numbers.length, target]')
})

test.describe('C# IntelliSense', () => {
  test.skip(!existsSync('apps/web/dist/dotnet/_framework/dotnet.js') && !process.env.REQUIRE_CSHARP, 'App built without .NET.')

  test('errors are underlined as you type, and a dot suggests members', async ({ page }) => {
    test.setTimeout(2 * 60_000)
    await page.goto('/solve/pair-sum/csharp')
    await expect.poll(() => editorText(page)).toContain('public int[] PairSum(int[] numbers, int target)')
    await setCode(page, 'public int[] PairSum(int[] numbers, int target)\n{\n    int total = "ten";\n    return [];\n}')
    const errors = page.getByTestId('code-editor').locator('.squiggly-error')
    await expect(errors.first()).toBeVisible({ timeout: 60_000 })

    // Fix the line, then ask for members of the int[] parameter.
    // LINQ's extension methods are offered once its using is written.
    await setCode(page, 'using System.Linq;\n\npublic int[] PairSum(int[] numbers, int target)\n{\n    return [];\n}')
    await page.getByTestId('code-editor').getByText('return []', { exact: false }).click()
    await page.keyboard.press('End')
    await page.keyboard.press('Enter')
    await page.keyboard.type('var n = numbers.')
    const suggest = page.locator('.suggest-widget')
    const label = (name: string) => suggest.locator('.monaco-list-row .label-name', { hasText: new RegExp(`^${name}$`) })
    // The reload in setCode restarts analysis, so the first list can wait on .NET loading again.
    await expect(label('Aggregate')).toBeVisible({ timeout: 60_000 })
    await page.keyboard.type('Len')
    await expect(label('Length')).toBeVisible()
    // LINQ extension methods are offered too (System.Linq is in scope).
    await page.keyboard.press('Backspace', { delay: 50 })
    await page.keyboard.press('Backspace')
    await page.keyboard.press('Backspace')
    await page.keyboard.type('Whe')
    await expect(label('Where')).toBeVisible()
  })
})

test('Report a problem opens a prefilled GitHub issue, with code only when the learner asks', async ({ page }) => {
  await page.goto('/solve/pair-sum/javascript')
  await setCode(page, reusesIndex)
  await page.getByTestId('run-examples').click()
  await expect(page.getByTestId('run-summary')).toContainText('Passed 1 of 2 examples')

  await page.getByTestId('report-problem').click()
  const dialog = page.getByTestId('report-dialog')
  await expect(dialog).toBeVisible()
  await expect(dialog).toContainText('the failing case, single')
  const body = async () => new URL((await page.getByTestId('report-open').getAttribute('href'))!).searchParams.get('body')!
  const href = new URL((await page.getByTestId('report-open').getAttribute('href'))!)
  expect(href.origin + href.pathname).toBe('https://github.com/MrCull/KataCache/issues/new')
  expect(await body()).toContain('`pair-sum`, revision 1')
  expect(await body()).toContain('Language: javascript')
  expect(await body()).toContain('Failing case: `single` (wrong-answer)')
  expect(await body()).not.toContain('export function pairSum')

  await page.getByTestId('report-include-code').check()
  expect(await body()).toContain('export function pairSum')
  await dialog.getByRole('button', { name: 'Cancel' }).click()
  await expect(dialog).toBeHidden()
})
