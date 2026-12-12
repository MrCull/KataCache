/**
 * Every challenge's JS/TS reference solution scores 100 through the real
 * workspace: content build → editor → TS emit → runner → judge → storage.
 * New challenge folders are picked up automatically.
 */
import { readFileSync, readdirSync, existsSync } from 'node:fs'
import { join } from 'node:path'
import { expect, test } from './fixtures.ts'
import { setCode } from './helpers.ts'

type Meta = { id: string; revision: number; languages: string[] }

function* challenges(dir = 'challenges'): Generator<{ dir: string; meta: Meta }> {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue
    const path = join(dir, entry.name)
    if (existsSync(join(path, 'challenge.json'))) yield { dir: path, meta: JSON.parse(readFileSync(join(path, 'challenge.json'), 'utf8')) }
    else yield* challenges(path)
  }
}

const RUNNABLE = { javascript: 'solution.js', typescript: 'solution.ts' } as const

for (const { dir, meta } of challenges()) {
  const cases = JSON.parse(readFileSync(join(dir, 'cases.json'), 'utf8')) as unknown[]
  for (const [language, file] of Object.entries(RUNNABLE)) {
    if (!meta.languages.includes(language)) continue
    test(`${meta.id} (${language}): the reference solution scores 100 in the browser`, async ({ page }) => {
      await page.goto(`/solve/${meta.id}/${language}`)
      await expect(page.getByTestId('code-editor').locator('.view-lines')).toBeVisible()
      await setCode(page, readFileSync(join(dir, 'reference', file), 'utf8'), meta.revision)
      await page.getByTestId('submit').click()
      await expect(page.getByTestId('run-summary')).toContainText(`Passed ${cases.length} of ${cases.length} tests`, { timeout: 20_000 })
      await expect(page.getByTestId('run-summary')).toContainText('Score 100')
    })
  }
}
