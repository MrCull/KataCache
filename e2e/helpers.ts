import type { Page } from '@playwright/test'
import { expect } from './fixtures.ts'

/**
 * Puts code in the editor the way a returning learner's work appears: as a
 * saved draft that loads with the page. (Synthetic paste and select-all differ
 * between Chromium, Firefox and WebKit; long typing triggers auto-closing.)
 */
export async function setCode(page: Page, code: string, revision = 1) {
  // Let C# analysis finish loading first: reloading mid-download makes WebKit log the aborted fetches as errors.
  await expect(page.locator('.code-editor[data-analysis="loading"]')).toHaveCount(0, { timeout: 60_000 })
  const match = /\/solve\/([^/]+)\/([^/?#]+)/.exec(page.url())!
  await page.evaluate(
    ([challengeId, language, source, revision]) =>
      new Promise<void>((resolve, reject) => {
        const open = indexedDB.open('practice')
        open.onerror = () => reject(open.error)
        open.onsuccess = () => {
          const tx = open.result.transaction('drafts', 'readwrite')
          tx.objectStore('drafts').put({ challengeId, revision, language, source, editedUtc: new Date().toISOString() })
          tx.oncomplete = () => (open.result.close(), resolve())
          tx.onerror = () => reject(tx.error)
        }
      }),
    [match[1]!, match[2]!, code, revision] as const,
  )
  await page.reload()
  // Monaco renders only the lines that fit, so compare what's visible with the start of the code.
  const expected = code.replace(/\s+/g, '')
  await expect
    .poll(async () => {
      const shown = (await editorText(page)).replace(/\s+/g, '')
      return shown.length >= Math.min(expected.length, 80) && expected.startsWith(shown)
    })
    .toBe(true)
}

/**
 * Waits until the browser is idle. Monaco colours new and edited lines in idle
 * time, and applies its indent rules only on a line it has coloured. Before then
 * Enter copies the line's indent and a typed `}` keeps the block's. Wait for this
 * before a test's first Enter in a fresh page, and before typing a `}` after Enter.
 */
export async function untilIdle(page: Page) {
  await page.evaluate(() => {
    // Monaco falls back to timers where a browser has no requestIdleCallback.
    const idle = window.requestIdleCallback ?? ((run: () => void) => setTimeout(run, 1))
    return new Promise<void>((resolve) => idle(() => idle(() => resolve())))
  })
}

export async function editorText(page: Page) {
  // Monaco reuses line elements after an edit, so their DOM order isn't the visual order: sort by position.
  const lines = await page
    .getByTestId('code-editor')
    .locator('.view-lines > .view-line')
    .evaluateAll((els) => els.map((el) => ({ top: parseFloat((el as HTMLElement).style.top), text: el.textContent ?? '' })))
  // Monaco renders spaces as non-breaking spaces.
  return lines
    .sort((a, b) => a.top - b.top)
    .map((l) => l.text)
    .join('\n')
    .replaceAll('\u00a0', ' ')
}

/**
 * The editor's shortcut modifier: `${mod(browserName)}+z`. Desktop Safari's user agent
 * says Mac, so Monaco expects Cmd in WebKit, even on a Linux host. Playwright's
 * `ControlOrMeta` follows the host OS instead, so it presses Ctrl there and fails.
 */
export const mod = (browserName: string) => (browserName === 'webkit' ? 'Meta' : 'Control')
