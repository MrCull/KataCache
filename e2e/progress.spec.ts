import { readFileSync } from 'node:fs'
import { expect, test } from './fixtures.ts'
import { setCode } from './helpers.ts'

const reference = readFileSync('challenges/algorithms/pair-sum/reference/solution.js', 'utf8')

test('a learner exports their progress and imports it into a fresh browser', async ({ page, browser }) => {
  await page.goto('/solve/pair-sum/javascript')
  await setCode(page, reference)
  await page.getByTestId('submit').click()
  await expect(page.getByTestId('completion')).toBeVisible()

  await page.getByRole('link', { name: 'Progress' }).click()
  await expect(page.getByTestId('progress-summary')).toContainText("You've solved 1 challenge, and you're on a 1-day streak.")
  await expect(page.getByTestId('storage-status')).toBeVisible()
  const downloading = page.waitForEvent('download')
  await page.getByTestId('export-progress').click()
  const download = await downloading
  expect(download.suggestedFilename()).toMatch(/^katacache-progress-\d{4}-\d{2}-\d{2}\.json$/)
  const file = await download.path()
  expect(JSON.parse(readFileSync(file, 'utf8'))).toMatchObject({ format: 'practice-progress', schemaVersion: 1 })

  // Another browser, with nothing saved: a new device, or Safari after it cleared the site.
  const fresh = await browser.newContext()
  const other = await fresh.newPage()
  await other.goto('/progress')
  await expect(other.getByTestId('progress-summary')).toContainText("You've solved 0 challenges.")

  await other.getByTestId('import-file').setInputFiles({ name: 'junk.json', mimeType: 'application/json', buffer: Buffer.from('{"format":"other"}') })
  await expect(other.getByTestId('progress-message')).toContainText('damaged')

  other.once('dialog', (d) => {
    expect(d.message()).toContain('Import 1 new solved challenge, 1 saved draft, 1 past submission?')
    void d.accept()
  })
  await other.getByTestId('import-file').setInputFiles(file)
  await expect(other.getByTestId('progress-message')).toHaveText('Imported 1 new solved challenge, 1 saved draft, 1 past submission.')
  await expect(other.getByTestId('progress-summary')).toContainText("You've solved 1 challenge, and you're on a 1-day streak.")

  // Importing the same file again changes nothing.
  await other.getByTestId('import-file').setInputFiles(file)
  await expect(other.getByTestId('progress-message')).toContainText('Nothing to import')

  await other.goto('/challenges')
  await expect(other.getByTestId('status-pair-sum')).toHaveText('Solved')
  await other.goto('/solve/pair-sum/javascript')
  await expect(other.getByTestId('code-editor')).toContainText('pairSum')
  await fresh.close()
})
