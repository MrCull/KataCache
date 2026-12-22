import { existsSync, readFileSync } from 'node:fs'
import { expect, test } from './fixtures.ts'
import { editorText, mod, setCode, untilIdle } from './helpers.ts'

const reference = readFileSync('challenges/algorithms/pair-sum/reference/solution.js', 'utf8')
const referenceTs = readFileSync('challenges/algorithms/pair-sum/reference/solution.ts', 'utf8')
const referenceCs = readFileSync('challenges/algorithms/pair-sum/reference/solution.cs', 'utf8')
const reusesIndex = readFileSync('challenges/algorithms/pair-sum/checks/wrong-reuses-index.js', 'utf8')


test('a learner fails, fixes, passes, and finds their work after a refresh', async ({ page }) => {
  await page.goto('/solve/pair-sum/javascript')
  await expect(page.getByRole('heading', { name: 'Pair sum', level: 1 })).toBeVisible()
  await expect.poll(() => editorText(page)).toContain('export function pairSum(numbers, target)')
  const level = page.getByTestId('level-progress').locator('.level-meter')
  await expect(level).toHaveAttribute('title', /^0 of \d+ Easy challenges solved in JavaScript$/)

  // A plausible mistake: the "single" example catches index reuse.
  await setCode(page, reusesIndex)
  await page.getByTestId('run-tests').click()
  await expect(page.getByTestId('run-summary')).toContainText('of 10 tests')
  const single = page.getByTestId('case-single')
  await expect(single.getByTestId('expected')).toHaveText('[]')
  await expect(single.getByTestId('actual')).toHaveText('[0,0]')
  // Every run is scored and saved.
  await expect(page.getByTestId('best-score')).toBeVisible()

  // The same code can't run twice; editing re-enables it and marks the old results as stale.
  await expect(page.getByTestId('run-tests')).toBeDisabled()
  await expect(page.getByTestId('run-hint')).toHaveText('Change your code to run again')
  await page.getByTestId('code-editor').locator('.view-lines').click()
  await page.keyboard.type(' ')
  await expect(page.getByTestId('stale-results')).toBeVisible()
  await expect(page.getByTestId('run-status')).toContainText('Code changed')
  await expect(page.getByTestId('run-tests')).toBeEnabled()
  await expect(page.getByTestId('run-hint')).toHaveCount(0)

  // Fix and run again.
  await setCode(page, reference)
  await expect(page.getByTestId('save-state')).toHaveText('Saved on this device')
  await page.getByTestId('run-tests').click()
  await expect(page.getByTestId('run-summary')).toContainText('Passed 10 of 10 tests')
  await expect(page.getByTestId('run-summary')).toContainText('Score 100')
  await expect(page.getByTestId('best-score')).toHaveText('✓ Solved')
  // The solve counts towards the level straight away.
  await expect(level).toHaveAttribute('title', /^1 of \d+ Easy challenges solved in JavaScript$/)
  await expect(page.getByTestId('completion')).toContainText('Challenge solved!')
  await expect(page.getByTestId('solve-runs')).toHaveText('2')

  await page.getByRole('button', { name: 'Back to code' }).click()
  await page.getByTestId('compare-reference').click()
  await expect(page.getByTestId('reference').locator('.keyword').first()).toBeVisible()
  expect((await page.getByTestId('reference').textContent())?.trim()).toBe(reference.trim())
  // Typing autosaves; a refresh keeps the draft and the best score.
  await page.getByTestId('code-editor').locator('.view-line').last().click()
  await page.keyboard.press('End')
  await page.keyboard.type('// mine')
  await expect(page.getByTestId('save-state')).toHaveText('Saved on this device')
  await page.reload()
  await expect.poll(() => editorText(page)).toContain('// mine')
  await expect.poll(() => editorText(page)).toContain('next.set(numbers[i], i)')
  await expect(page.getByTestId('best-score')).toHaveText('✓ Solved')

  await page.goto('/')
  await expect(page.getByTestId('status-pair-sum')).toHaveText('Solved')
})

test('running the untouched C# starter loads C#, shows real results, scores nothing and leaves Run on', async ({ page }) => {
  test.skip(!existsSync('apps/runner/dist/dotnet/_framework/dotnet.js') && !process.env.REQUIRE_CSHARP, 'Runner built without .NET.')
  const logs: string[] = []
  page.on('console', (m) => logs.push(m.text()))
  await page.goto('/solve/pair-sum/csharp')
  await expect.poll(() => editorText(page)).toContain('return [];')
  // The runner starts loading .NET as the challenge opens, before Run tests.
  await expect.poll(() => logs.some((l) => l.includes('[cs-worker] warming .NET'))).toBe(true)
  await page.getByTestId('run-tests').click()
  await expect(page.getByTestId('loading-csharp')).toHaveText(/Loading C#|Compiling C#/)
  await expect(page.getByTestId('run-status')).toHaveText(/C#.*· \d+%/)
  await expect(page.getByTestId('run-summary')).toContainText('of 10 tests', { timeout: 60_000 })
  await expect(page.getByTestId('run-summary')).not.toContainText('Score')
  await expect(page.getByTestId('starter-unscored')).toBeVisible()
  await expect(page.getByTestId('best-score')).toHaveCount(0)
  await expect(page.getByTestId('run-tests')).toBeEnabled()
  await expect(page.getByTestId('run-hint')).toHaveCount(0)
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
  await page.getByTestId('run-tests').click()
  await expect(page.getByTestId('stop')).toBeEnabled()
  await page.getByTestId('stop').click()
  await expect(page.getByTestId('run-cancelled')).toBeVisible({ timeout: 5000 })
  // A stopped run saved nothing, so the same code can run again.
  await expect(page.getByTestId('run-tests')).toBeEnabled()
  await expect.poll(() => editorText(page)).toContain('while (true)')
  await expect(page.locator('[data-testid="best-score"]')).toHaveCount(0)

  await setCode(page, reference)
  await page.getByTestId('run-tests').click()
  await expect(page.getByTestId('run-summary')).toContainText('Passed 10 of 10 tests')
})

test('TypeScript errors are shown with their line and nothing runs', async ({ page }) => {
  await page.goto('/solve/pair-sum/typescript')
  await expect.poll(() => editorText(page)).toContain('export function pairSum(numbers: number[], target: number): number[]')
  await setCode(page, 'export function pairSum(numbers: number[], target: number): number[] {\n  const total: number = "ten"\n  return []\n}')
  await page.getByTestId('run-tests').click()
  const errors = page.getByTestId('compile-errors')
  await expect(errors).toContainText('nothing ran')
  await expect(errors.getByRole('button', { name: 'Line 2' })).toBeVisible()
  await expect(errors).toContainText('not assignable')

  await setCode(page, referenceTs.replace('  const next', '  console.log("Hi!");\n  const next'))
  await page.getByTestId('run-tests').click()
  await expect(page.getByTestId('run-summary')).toContainText('Passed 10 of 10 tests')
  await expect(page.locator('.log-lines pre')).toHaveCount(10)
  await expect(page.locator('.log-lines pre').first()).toHaveText('Hi!')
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
  await page.keyboard.press('Space')
  await expect.poll(() => editorText(page)).toContain('numbers.map ')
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

test('Java suggests the methods of what comes before the dot, with their types', async ({ page }) => {
  await page.goto('/solve/pair-sum/java')
  await expect.poll(() => editorText(page)).toContain('class Solution')
  await setCode(page, 'import java.util.*;\n\nclass Solution {\n    public int[] pairSum(int[] numbers, int target) {\n        Map<Integer, List<String>> seen = new HashMap<>();\n        return numbers;\n    }\n}')
  await page.getByTestId('code-editor').getByText('seen = new', { exact: false }).click()
  await page.keyboard.press('End')
  await page.keyboard.press('Enter')
  await page.keyboard.type('seen.')
  const suggest = page.locator('.suggest-widget')
  const label = (name: string) => suggest.locator('.monaco-list-row .label-name', { hasText: new RegExp(`^${name}$`) })
  await expect(label('containsKey')).toBeVisible({ timeout: 15_000 })
  await page.keyboard.type('getO')
  await expect(label('getOrDefault')).toBeVisible()
  await expect(suggest).toContainText('getOrDefault(Object, List<String>): List<String>')
  // A dot takes the suggestion, as in the other languages.
  await page.keyboard.press('.')
  await expect.poll(() => editorText(page)).toContain('seen.getOrDefault.')
})

test('C# compile errors are shown on the learner’s line, then the reference passes', async ({ page }) => {
  test.skip(!existsSync('apps/runner/dist/dotnet/_framework/dotnet.js') && !process.env.REQUIRE_CSHARP, 'Runner built without .NET.')
  await page.goto('/solve/pair-sum/csharp')
  await expect.poll(() => editorText(page)).toContain('public int[] PairSum(int[] numbers, int target)')
  await setCode(page, 'public int[] PairSum(int[] numbers, int target)\n{\n    int total = "ten";\n    return [];\n}')
  await page.getByTestId('run-tests').click()
  const errors = page.getByTestId('compile-errors')
  await expect(errors).toContainText('nothing ran', { timeout: 60_000 })
  await expect(errors.getByRole('button', { name: 'Line 3' })).toBeVisible()
  await expect(errors).toContainText('CS0029')

  await setCode(page, referenceCs.replace('{', '{\n    Console.WriteLine("Hi!");'))
  await page.getByTestId('run-tests').click()
  await expect(page.getByTestId('run-summary')).toContainText('Score 100', { timeout: 60_000 })
  await expect(page.locator('.log-lines pre')).toHaveCount(10)
  await expect(page.locator('.log-lines pre').first()).toHaveText('Hi!')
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
    await page.keyboard.press('.')
    await expect.poll(() => editorText(page)).toContain('    var n = numbers.Where.')
  })
})

test('a run’s verdict sits beside Run tests and Results share the window with the editor', async ({ page }) => {
  // The desktop the design review used: results used to land below the fold.
  await page.setViewportSize({ width: 1363, height: 936 })
  await page.goto('/solve/biggest-value/javascript')
  await expect.poll(() => editorText(page)).toContain('export function biggestValue')
  await page.getByTestId('run-tests').click()
  const status = page.getByTestId('run-status')
  await expect(status).toHaveText(/^✗ \d+\/10 passed · Starter not scored$/, { timeout: 60_000 })
  // Beside the button, on its row.
  const run = (await page.getByTestId('run-tests').boundingBox())!
  const chip = (await status.boundingBox())!
  expect(Math.abs(chip.y + chip.height / 2 - (run.y + run.height / 2))).toBeLessThan(4)
  // The first failure is open and on screen without scrolling the page.
  const failure = page.locator('details[open]').first()
  await expect(failure).toBeInViewport()
  expect(await page.evaluate(() => scrollY)).toBe(0)

  // Inspect the full comparison without losing the code or changing the saved split.
  await page.getByRole('button', { name: 'Expand test results' }).click()
  await expect(page.getByTestId('code-editor')).toBeHidden()
  const expanded = (await page.locator('.results-wrap').boundingBox())!
  const column = (await page.getByRole('region', { name: 'Code', exact: true }).boundingBox())!
  expect(Math.abs(expanded.y + expanded.height - column.y - column.height)).toBeLessThan(2)
  await expect(failure.getByTestId('actual')).toBeInViewport()
  await page.getByRole('button', { name: 'Restore editor' }).click()
  await expect.poll(() => editorText(page)).toContain('export function biggestValue')

  const columns = page.getByRole('separator', { name: 'Resize the problem and code' })
  await columns.press('ArrowRight')
  await expect(columns).toHaveAttribute('aria-valuenow', '47')
  await page.getByRole('button', { name: 'Wrap lines' }).click()

  // The divider starts at half and moves with the keyboard, and the split is kept.
  const handle = page.getByRole('separator', { name: 'Resize the editor and results' })
  const before = (await page.getByTestId('code-editor').boundingBox())!.height
  await handle.focus()
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('ArrowDown')
  await expect(handle).toHaveAttribute('aria-valuenow', '60')
  await expect.poll(async () => (await page.getByTestId('code-editor').boundingBox())!.height).toBeGreaterThan(before + 40)
  await page.reload()
  await expect(page.getByRole('separator', { name: 'Resize the editor and results' })).toHaveAttribute('aria-valuenow', '60')
  await expect(columns).toHaveAttribute('aria-valuenow', '47')
  await expect(page.getByRole('button', { name: 'Wrap lines' })).toHaveAttribute('aria-pressed', 'false')
})

test('a correct but O(n²) solution gets the scaling note, and the reference does not', async ({ page }) => {
  const slow = readFileSync('challenges/algorithms/next-warmer-day/checks/slow-scan-ahead.js', 'utf8')
  const fast = readFileSync('challenges/algorithms/next-warmer-day/reference/solution.js', 'utf8')
  await page.goto('/solve/next-warmer-day/javascript')
  await setCode(page, slow)
  await page.getByTestId('run-tests').click()
  await expect(page.getByTestId('case-growth-2000-never-warmer')).toContainText('Passed', { timeout: 30_000 })
  await expect(page.getByTestId('scaling-note')).toContainText('which is how n² grows. The goal is O(n)')

  await setCode(page, fast)
  await page.getByTestId('run-tests').click()
  await expect(page.getByTestId('run-summary')).toContainText('Score 100')
  await expect(page.getByTestId('scaling-note')).toHaveCount(0)
})

test('code zoom persists and Enter follows the current block', async ({ page }) => {
  await page.goto('/solve/pair-sum/javascript')
  const zoom = page.getByLabel('Code zoom')
  await zoom.selectOption('120')
  const lines = page.getByTestId('code-editor').locator('.view-lines')
  await expect(lines).toHaveCSS('font-size', '18px')
  await setCode(page, 'function example() {\n  if (true) {')
  await expect(zoom).toHaveValue('120')
  await lines.locator('.view-line').last().click()
  await page.keyboard.press('End')
  await untilIdle(page)
  await page.keyboard.press('Enter')
  await page.keyboard.type('x;')
  await page.keyboard.press('Enter')
  await page.keyboard.type('y;')
  await page.keyboard.press('Enter')
  await untilIdle(page)
  await page.keyboard.type('}')
  await expect.poll(() => editorText(page)).toContain('\n    x;\n    y;\n  }')
})

test('the Comment button and Ctrl+/ comment and uncomment the selected lines', async ({ page, browserName }) => {
  await page.goto('/solve/pair-sum/python')
  await setCode(page, 'def pair_sum(numbers, target):\n    seen = {}\n    return []')
  const lines = page.getByTestId('code-editor').locator('.view-line')
  // Select the last two lines: the button comments both, at their shared indent.
  await lines.nth(1).click()
  await page.keyboard.press('Home')
  await page.keyboard.press('Shift+ArrowDown')
  await page.keyboard.press('Shift+End')
  await page.getByRole('button', { name: 'Comment lines' }).click()
  await expect.poll(() => editorText(page)).toBe('def pair_sum(numbers, target):\n    # seen = {}\n    # return []')
  // The selection is kept, so the shortcut undoes it.
  await page.keyboard.press(`${mod(browserName)}+/`)
  await expect.poll(() => editorText(page)).toBe('def pair_sum(numbers, target):\n    seen = {}\n    return []')
})
