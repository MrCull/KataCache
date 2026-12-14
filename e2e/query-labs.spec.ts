/**
 * EF Core query labs end to end: the app analyses the learner's query against
 * EF Core, the runner seeds SQLite and runs it, and the app grades the rows and
 * the Query contract, showing the SQL that ran.
 */
import { existsSync, readFileSync } from 'node:fs'
import { expect, test } from './fixtures.ts'
import { editorText, setCode } from './helpers.ts'

const dir = 'challenges/query-labs/highest-spending-customers'
const reference = readFileSync(`${dir}/reference/solution.cs`, 'utf8')
const loadsFirst = readFileSync(`${dir}/checks/wrong-loads-orders-first.cs`, 'utf8')

test.describe('EF Core query labs', () => {
  test.skip(
    (!existsSync('apps/runner/dist/dotnet/_framework/dotnet.js') || !existsSync('apps/web/dist/dotnet/_framework/dotnet.js')) && !process.env.REQUIRE_CSHARP,
    'Built without .NET.',
  )

  test('the catalogue lists the lab for C# only', async ({ page }) => {
    await page.goto('/challenges')
    await page.getByRole('searchbox').fill('highest spending')
    const lab = page.getByTestId('challenge-highest-spending-customers')
    await expect(lab).toContainText('Highest spending customers')
    // Learners practising JavaScript still see it, told it's C# only, and it opens in C#.
    await expect(lab).toContainText('C# only')
    await expect(lab.getByRole('link')).toHaveAttribute('href', '/solve/highest-spending-customers/csharp')
  })

  test('the problem shows the tables, how they join, and each example as rows', async ({ page }) => {
    await page.goto('/solve/highest-spending-customers/csharp')
    const schema = page.getByTestId('schema')
    await expect(schema.getByRole('region', { name: 'Table Customers' })).toContainText('Id')
    await expect(schema.getByRole('region', { name: 'Table Orders' })).toContainText('CustomerId')
    await expect(schema.locator('.key.foreign')).toHaveAttribute('title', 'Foreign key → Customers.Id')
    await expect(schema.locator('.links path').first()).toBeAttached()
    await expect(schema).toContainText('IQueryable<CustomerSpend>')

    const customers = page.getByRole('table').filter({ hasText: 'db.Customers' })
    await expect(customers).toContainText('Dev')
    await page.getByTestId('example-tie-at-the-cutoff').click()
    await expect(customers).toContainText('Eli')
    await expect(page.getByRole('table').last()).toContainText('3000')
  })

  test('the reference compiles cleanly in the editor and scores 100, with its SQL shown', async ({ page }) => {
    test.setTimeout(3 * 60_000)
    await page.goto('/solve/highest-spending-customers/csharp')
    await expect.poll(() => editorText(page)).toContain('public IQueryable<CustomerSpend> HighestSpenders(ShopContext db)')
    await setCode(page, reference)
    // EF Core's types resolve in live analysis: no errors once it has answered.
    await expect(page.locator('.code-editor[data-analysis="ready"]')).toHaveCount(1, { timeout: 60_000 })
    await expect(page.getByTestId('code-editor').locator('.squiggly-error')).toHaveCount(0)

    await page.getByTestId('submit').click()
    await expect(page.getByTestId('run-summary')).toContainText('Score 100', { timeout: 90_000 })
    const tie = page.getByTestId('case-tie-at-the-cutoff')
    await tie.locator('summary').click()
    await expect(tie.locator('pre.detail')).toContainText('Executed SQL:')
    await expect(tie.locator('pre.detail')).toContainText('GROUP BY')
  })

  test('loading the orders first fails the Query contract even though the rows are right', async ({ page }) => {
    test.setTimeout(3 * 60_000)
    await page.goto('/solve/highest-spending-customers/csharp')
    await expect.poll(() => editorText(page)).toContain('HighestSpenders(ShopContext db)')
    await setCode(page, loadsFirst)
    await page.getByTestId('run-examples').click()
    await expect(page.getByTestId('run-summary')).toContainText('Passed 0 of 2 examples', { timeout: 90_000 })
    const first = page.getByTestId('case-paid-only-and-ties')
    await expect(first.locator('pre.detail')).toContainText('Query contract')
    await expect(first.getByTestId('actual')).toContainText('1200')
    expect(await first.getByTestId('actual').innerText()).toBe(await first.getByTestId('expected').innerText())
  })
})
