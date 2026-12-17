/**
 * SQL on query labs end to end: the runner's SQL worker seeds a read-only
 * SQLite database per case under the deployed CSP, runs the learner's SELECT,
 * and the app grades the rows by position.
 */
import { readFileSync } from 'node:fs'
import { expect, test } from './fixtures.ts'
import { editorText, setCode } from './helpers.ts'

const dir = 'challenges/query-labs/customers-in-london'

test.describe('SQL query labs', () => {
  test('opens in SQL with its own wording, fails the starter, explains a mistake and passes the reference', async ({ page }) => {
    await page.goto('/solve/customers-in-london/sql')
    await expect.poll(() => editorText(page)).toContain('Columns, in order: Id, Name.')
    await expect(page.getByRole('region', { name: 'Problem' })).toContainText('Write one SQL SELECT')
    await page.getByRole('tab', { name: 'Data', exact: true }).click()
    await expect(page.getByTestId('schema')).toContainText('Your query returns these columns, in this order:')

    await page.getByTestId('run-tests').click()
    await expect(page.getByTestId('run-summary')).toContainText('Passed', { timeout: 30_000 })
    await expect(page.getByTestId('run-summary')).not.toContainText('Score 100')

    await setCode(page, readFileSync(`${dir}/checks/wrong-columns-swapped.sql`, 'utf8'))
    await page.getByTestId('run-tests').click()
    const small = page.getByTestId('case-small-store')
    await expect(small.locator('pre.detail')).toContainText('Result: row 1, column 1 (Id) should be a whole number', { timeout: 30_000 })

    await setCode(page, 'DELETE FROM Customers;')
    await page.getByTestId('run-tests').click()
    await expect(page.getByTestId('case-small-store').locator('pre.detail')).toContainText('The database is read-only here', { timeout: 30_000 })

    await setCode(page, readFileSync(`${dir}/reference/solution.sql`, 'utf8'))
    await page.getByTestId('run-tests').click()
    await expect(page.getByTestId('run-summary')).toContainText('Score 100', { timeout: 30_000 })
  })
})
