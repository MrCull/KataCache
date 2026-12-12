import type { Page } from '@playwright/test'
import { expect } from './fixtures.ts'

/**
 * Puts code in the editor the way a returning learner's work appears: as a
 * saved draft that loads with the page. (Synthetic paste and select-all differ
 * between Chromium, Firefox and WebKit; long typing triggers auto-closing.)
 */
export async function setCode(page: Page, code: string, revision = 1) {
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
  await expect.poll(async () => (await editorText(page)).replace(/\s+/g, '')).toBe(code.replace(/\s+/g, ''))
}

export async function editorText(page: Page) {
  // Monaco renders spaces as non-breaking spaces.
  return (await page.getByTestId('code-editor').locator('.view-lines').innerText()).replaceAll('\u00a0', ' ')
}
