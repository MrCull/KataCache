/**
 * C# usings: learners write their own (the starter has only `using System;`),
 * add more from a menu, Ctrl+. or a compile error, and challenges can ban some.
 */
import { existsSync } from 'node:fs'
import { expect, test } from './fixtures.ts'
import { editorText, mod, setCode } from './helpers.ts'

const hasCSharp = () => existsSync('apps/runner/dist/dotnet/_framework/dotnet.js') || !!process.env.REQUIRE_CSHARP

test('the C# starter imports only System, and the menu adds a using after it', async ({ page, browserName }) => {
  await page.goto('/solve/pair-sum/csharp')
  await expect.poll(() => editorText(page)).toContain('using System;')
  const menu = page.getByTestId('namespace-menu')
  await menu.getByText('Add using').click()
  await expect(menu.getByTestId('add-using-System')).toBeDisabled()
  await expect(menu.getByTestId('add-using-System')).toContainText('✓ Added')
  await menu.getByTestId('add-using-System.Linq').click()
  await expect.poll(() => editorText(page)).toMatch(/^using System;\nusing System\.Linq;\n\npublic int\[\] PairSum/)
  await expect(page.getByTestId('save-state')).toHaveText('Saved on this device')
  // One undo removes it again.
  await page.getByTestId('code-editor').locator('.view-lines').click()
  await page.keyboard.press(`${mod(browserName)}+z`)
  await expect.poll(() => editorText(page)).not.toContain('System.Linq')
})

test('Ctrl+. on a known type offers to add its using', async ({ page, browserName }) => {
  await page.goto('/solve/pair-sum/csharp')
  await expect.poll(() => editorText(page)).toContain('using System;')
  await setCode(page, 'using System;\n\npublic int[] PairSum(int[] numbers, int target)\n{\n    var text = new StringBuilder')
  await page.getByTestId('code-editor').locator('.view-line', { hasText: 'StringBuilder' }).click()
  await page.keyboard.press('End')
  await page.keyboard.press('ArrowLeft')
  await page.keyboard.press(`${mod(browserName)}+.`)
  await page.getByText('Add using System.Text;').click()
  await expect.poll(() => editorText(page)).toMatch(/^using System;\nusing System\.Text;\n/)
})

// The rules line and the greyed-out menu item are component tests (SolveView.test.ts).
test('a banned namespace is refused with a clear message on its line', async ({ page }) => {
  await page.route('**/content/packs/pair-sum.*.json', async (route) => {
    const pack = await (await route.fetch()).json()
    pack.meta.bannedNamespaces = ['System.Linq']
    await route.fulfill({ json: pack })
  })
  await page.goto('/solve/pair-sum/csharp')
  await setCode(page, 'using System;\nusing System.Linq;\n\npublic int[] PairSum(int[] numbers, int target)\n{\n    return [];\n}\n')
  await page.getByTestId('run-examples').click()
  const errors = page.getByTestId('compile-errors')
  await expect(errors).toContainText("System.Linq isn't allowed in this challenge")
  await expect(errors.getByRole('button', { name: 'Line 2' })).toBeVisible()
})

test('a compile error for a missing using has a button that adds it', async ({ page }) => {
  test.skip(!hasCSharp(), 'Runner built without .NET.')
  await page.goto('/solve/pair-sum/csharp')
  await expect.poll(() => editorText(page)).toContain('using System;')
  await setCode(page, 'using System;\n\npublic int[] PairSum(int[] numbers, int target)\n{\n    var seen = new HashSet<int>();\n    return [];\n}\n')
  await page.getByTestId('run-examples').click()
  const errors = page.getByTestId('compile-errors')
  await expect(errors).toContainText('CS0246', { timeout: 60_000 })
  await errors.getByTestId('fix-System.Collections.Generic').click()
  await expect.poll(() => editorText(page)).toMatch(/^using System;\nusing System\.Collections\.Generic;\n/)
  await page.getByTestId('run-examples').click()
  await expect(page.getByTestId('run-summary')).toContainText('Passed 1 of 2 examples', { timeout: 60_000 })
})
