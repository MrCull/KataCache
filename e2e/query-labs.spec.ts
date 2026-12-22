/**
 * EF Core query labs end to end: the app analyses the learner's query against
 * EF Core, the runner seeds SQLite and runs it, and the app grades the rows and
 * the Query contract, showing the SQL that ran.
 */
import { existsSync, readFileSync } from 'node:fs'
import { expect, test } from './fixtures.ts'
import { editorText, setCode, untilIdle } from './helpers.ts'

const dir = 'challenges/query-labs/highest-spending-customers'
const reference = readFileSync(`${dir}/reference/solution.cs`, 'utf8')
const loadsFirst = readFileSync(`${dir}/checks/wrong-loads-orders-first.cs`, 'utf8')

test.describe('EF Core query labs', () => {
  test.skip(
    (!existsSync('apps/runner/dist/dotnet/_framework/dotnet.js') || !existsSync('apps/web/dist/dotnet/_framework/dotnet.js')) && !process.env.REQUIRE_CSHARP,
    'Built without .NET.',
  )

  test('Space and dot complete the suggested OrderStatus enum in a filter', async ({ page }) => {
    test.setTimeout(90_000)
    await page.goto('/solve/paid-order-lines/csharp')
    await expect(page.locator('.code-editor[data-analysis="ready"]')).toHaveCount(1, { timeout: 60_000 })
    await page.getByTestId('code-editor').locator('.view-line').filter({ hasText: 'db.OrderLines' }).click()
    await page.keyboard.press('End')
    await page.keyboard.press('Enter')
    await page.keyboard.insertText('.Where(o => o.Order.Status == )')
    await page.keyboard.press('ArrowLeft')
    const selected = page.locator('.suggest-widget .monaco-list-row.focused .label-name')
    await page.keyboard.type('OrderSt')
    await expect(selected).toHaveText('OrderStatus')
    await page.keyboard.press('Space')
    await expect.poll(() => editorText(page)).toContain('== OrderStatus )')

    // Remove the inserted suffix and request the same suggestion again.
    for (let i = 0; i < 'atus '.length; i++) await page.keyboard.press('Backspace')
    await page.keyboard.press('Control+Space')
    await expect(selected).toHaveText('OrderStatus')
    await page.keyboard.press('.')
    await expect.poll(() => editorText(page)).toContain('== OrderStatus.)')
    await expect(page.locator('.suggest-widget .label-name', { hasText: /^Paid$/ })).toBeVisible()
  })

  test('the reference compiles cleanly in the editor and scores 100, with its SQL shown', async ({ page }) => {
    test.setTimeout(3 * 60_000)
    await page.goto('/solve/highest-spending-customers/csharp')
    await expect.poll(() => editorText(page)).toContain('public IQueryable<CustomerSpend> HighestSpenders(\n    ShopContext db)')
    await page.setViewportSize({ width: 1363, height: 936 })
    await page.getByRole('tab', { name: 'Data', exact: true }).click()
    await expect(page.getByRole('heading', { name: 'The data' })).toBeInViewport()
    await setCode(page, reference)
    // EF Core's types resolve in live analysis: no errors once it has answered.
    await expect(page.locator('.code-editor[data-analysis="ready"]')).toHaveCount(1, { timeout: 60_000 })
    await expect(page.getByTestId('code-editor').locator('.squiggly-error')).toHaveCount(0)

    const editor = page.getByTestId('code-editor')
    const top = (await editor.boundingBox())!.y
    await page.getByTestId('run-tests').click()
    await expect(page.getByTestId('run-summary')).toContainText('Score 100', { timeout: 90_000 })
    await page.getByRole('button', { name: 'Back to code' }).click()
    await expect(page.getByRole('dialog')).toHaveCount(0)
    expect((await editor.boundingBox())!.y).toBe(top)
    const toolbar = page.getByRole('toolbar', { name: 'Run controls' })
    expect(await toolbar.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true)
    // View SQL in the summary opens the first case at its SQL; a pass shows one table that matches.
    await page.getByTestId('view-sql').click()
    const firstCase = page.locator('.cases > li').first()
    await expect(firstCase.getByTestId('sql')).toBeInViewport()
    await expect(firstCase.getByTestId('matches-expected')).toBeVisible()
    const tie = page.getByTestId('case-tie-at-the-cutoff')
    await tie.locator('summary').first().click()
    await expect(tie.getByTestId('sql')).toContainText('GROUP BY')
    // The dataset waits behind a click, so the comparison and SQL come first.
    await expect(tie.getByTestId('dataset')).not.toHaveAttribute('open')
  })

  test('the N+1 lab fails a query per customer, shows every command, then passes one query', async ({ page }) => {
    test.setTimeout(4 * 60_000)
    const lab = 'challenges/query-labs/orders-per-customer'
    await page.goto('/solve/orders-per-customer/csharp')
    await expect.poll(() => editorText(page)).toContain('public List<CustomerOrderCount> OrdersPerCustomer(')
    await setCode(page, readFileSync(`${lab}/checks/wrong-n-plus-one.cs`, 'utf8'))
    await page.getByTestId('run-tests').click()
    await expect(page.getByTestId('run-summary')).toContainText('Passed 1 of 11', { timeout: 90_000 })
    const small = page.getByTestId('case-small-store')
    await expect(small.locator('pre.detail')).toContainText("but 7 ran. A query inside a loop runs once for every row: that's the N+1 problem.")
    await expect(small.getByTestId('sql').locator('summary')).toHaveText('SQL (7 commands)')

    await setCode(page, readFileSync(`${lab}/reference/solution.cs`, 'utf8'))
    await page.getByTestId('run-tests').click()
    await expect(page.getByTestId('run-summary')).toContainText('Score 100', { timeout: 90_000 })
  })

  test('loading the orders first fails the Query contract even though the rows are right', async ({ page }) => {
    test.setTimeout(3 * 60_000)
    await page.goto('/solve/highest-spending-customers/csharp')
    await expect.poll(() => editorText(page)).toContain('ShopContext db)')
    await setCode(page, loadsFirst)
    await page.getByTestId('run-tests').click()
    await expect(page.getByTestId('run-summary')).toContainText('Passed 0 of', { timeout: 90_000 })
    const first = page.getByTestId('case-paid-only-and-ties')
    await expect(first.locator('pre.detail')).toContainText('Query contract')
    await expect(first.getByTestId('actual')).toContainText('1200')
    expect(await first.getByTestId('actual').innerText()).toBe(await first.getByTestId('expected').innerText())
  })
})

test('Enter aligns a new LINQ step with Select in Paid order lines', async ({ page }) => {
  await page.setViewportSize({ width: 1540, height: 1040 })
  await page.goto('/solve/paid-order-lines/csharp')
  const line = page.getByTestId('code-editor').locator('.view-line').filter({ hasText: 'db.OrderLines' })
  await line.click()
  await page.keyboard.press('End')
  await untilIdle(page)
  await page.keyboard.press('Enter')
  await page.keyboard.insertText('.Where(row => row.Quantity > 0)')
  await page.keyboard.press('Enter')
  await page.keyboard.insertText('.OrderBy(row => row.OrderId)')
  await expect.poll(() => editorText(page)).toContain('    return db.OrderLines\n        .Where(row => row.Quantity > 0)\n        .OrderBy(row => row.OrderId)\n        .Select')
})
