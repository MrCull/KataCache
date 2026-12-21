import { existsSync } from 'node:fs'
import { expect, test } from './fixtures.ts'

test('skip sticks until a full reset', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Skip the tutorial' }).click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await page.reload()
  await expect(page.getByTestId('catalogue')).toBeVisible()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await page.goto('/progress')
  page.once('dialog', dialog => dialog.accept())
  await page.getByTestId('reset-progress').click()
  await expect(page.getByRole('dialog')).toContainText('Welcome, new apprentice.')
})

// The right answer (B) and the wrong one (A) in each language's lesson.
const answers = (language: string) => language === 'SQL' ? { right: /FROM Customers/, wrong: /FROM Products/ } : { right: /a \+ b/, wrong: /a - b/ }
const titles = (language: string) => language === 'SQL' ? 'List every customer' : 'Add up two numbers'

for (const language of ['JavaScript', 'TypeScript', 'Python', 'SQL', 'C#', 'Java']) {
  test('first lesson runs once in ' + language, async ({ page }) => {
    test.skip(language === 'C#' && !existsSync('apps/runner/dist/dotnet/_framework/dotnet.js') && !process.env.REQUIRE_CSHARP)
    test.setTimeout(90000)
    await page.setViewportSize(language === 'TypeScript' ? { width: 390, height: 844 } : { width: 1440, height: 860 })
    await page.goto('/')
    const dialog = page.getByRole('dialog')
    await expect(dialog).toContainText('Welcome, new apprentice.')
    await expect(dialog).toContainText('No account, nothing to install.')
    await expect(dialog).toContainText('Which path will you walk?')
    await dialog.getByRole('button', { name: language, exact: true }).click()
    await expect(dialog).toContainText('Tutorial · Step 2 of 3')
    await expect(dialog.getByRole('heading')).toHaveText(titles(language))
    await dialog.getByRole('button', { name: answers(language).right }).click()
    await expect(dialog).toContainText('Taking you to the challenge area…')
    await expect(page.getByText('Watch how to run tests')).toBeInViewport({ timeout: 30000 })
    await expect(dialog).toContainText('Challenge solved!', { timeout: 60000 })
    await expect(dialog).toContainText(titles(language))
    await expect(dialog).not.toContainText('tests passed')
    await expect(dialog.getByRole('img', { name: /summit of Mount Fuji/ })).toHaveJSProperty('naturalWidth', 1260)
    const sql = language === 'SQL'
    await expect(dialog.getByRole('link', { name: /Continue · Basics/ })).toContainText(sql ? 'Customers in London' : 'Biggest value')
    await expect(dialog.getByRole('link', { name: /Skip ahead to Easy/ })).toContainText(sql ? 'Customers who never ordered' : 'Anagram test')
    const catalogue = dialog.getByRole('link', { name: 'All challenges' })
    await expect(catalogue).toHaveAttribute('href', '/')
    if (language === 'TypeScript') {
      await catalogue.click()
      await expect(page).toHaveURL(/:\d+\/$/)
      await expect(dialog).toHaveCount(0)
      return
    }
    await page.keyboard.press('Escape')
    await expect(dialog).toHaveCount(0)
    await expect(page.getByTestId('completion')).toBeInViewport()
    await expect(page.getByTestId('day-streak')).toHaveAccessibleName('Day streak: 1 day')
    await page.reload()
    await expect(page.getByTestId('last-run')).toContainText('Solved')
    await expect(dialog).toHaveCount(0)
  })
}

// The wrong choice must compile and fail the tests in every language, so "Look closer" teaches rather than shows a build error.
for (const language of ['JavaScript', 'TypeScript', 'Python', 'SQL', 'C#', 'Java']) {
  test('the wrong first answer fails the tests in ' + language, async ({ page }) => {
    test.skip(language === 'C#' && !existsSync('apps/runner/dist/dotnet/_framework/dotnet.js') && !process.env.REQUIRE_CSHARP)
    test.setTimeout(90000)
    await page.goto('/')
    const dialog = page.getByRole('dialog')
    await dialog.getByRole('button', { name: language, exact: true }).click()
    await dialog.getByRole('button', { name: answers(language).wrong }).click()
    await expect(page.getByText('Look closer. Try again.')).toBeVisible({ timeout: 60000 })
    await expect(page.getByTestId('run-summary')).toContainText(/Passed \d+ of 10 tests/)
  })
}

test.describe('touch introduction', () => {
  test.use({ hasTouch: true, viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' })
  test('correct a mistake and replay without changing the saved answer', async ({ page }) => {
    await page.goto('/')
    const dialog = page.getByRole('dialog')
    await dialog.getByRole('button', { name: 'JavaScript' }).click()
    await dialog.getByRole('button', { name: /a - b/ }).click()
    await expect(page.getByText('Look closer. Try again.')).toBeVisible()
    const editor = page.getByTestId('plain-editor')
    await editor.fill((await editor.inputValue()).replace('a - b', 'a + b') + '\n// my answer')
    await page.getByTestId('run-tests').click()
    await expect(dialog).toContainText('Challenge solved!')
    await dialog.getByRole('button', { name: 'Close' }).click()
    await page.getByRole('link', { name: 'Progress', exact: true }).click()
    await page.getByRole('button', { name: 'Replay introduction' }).click()
    await dialog.getByRole('button', { name: 'JavaScript' }).click()
    await dialog.getByRole('button', { name: /a - b/ }).click()
    await expect(page.getByText('Look closer. Try again.')).toBeVisible()
    await page.reload()
    await page.getByTestId('tab-code').click()
    await expect(editor).toHaveValue(/my answer/)
    await expect(page.getByTestId('last-run')).toContainText('10/10')
  })
})

test('the tutorial challenge, opened from the catalogue, asks the same question and runs the answer', async ({ page }) => {
  test.setTimeout(90000)
  await page.goto('/')
  await page.getByRole('button', { name: 'Skip the tutorial' }).click()
  await expect(page.getByRole('heading', { name: /^Tutorial/ })).toBeVisible()
  await page.getByRole('link', { name: 'Add up two numbers' }).click()
  const dialog = page.getByRole('dialog')
  await expect(dialog).toContainText('Tutorial · Step 2 of 3')
  await expect(page).toHaveURL(/:\d+\/$/)
  await dialog.getByRole('button', { name: /a \+ b/ }).click()
  await expect(page.getByText('Watch how to run tests')).toBeInViewport({ timeout: 30000 })
  await expect(dialog).toContainText('Challenge solved!', { timeout: 60000 })
})
