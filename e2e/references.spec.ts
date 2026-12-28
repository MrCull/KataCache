/**
 * Every challenge's JS/TS reference solution must score 100 in the browser.
 * New challenge folders are picked up automatically. Two layers keep this
 * fast as the catalogue grows:
 *
 * 1. Runner sweep (Chromium only, one page): every reference, every case,
 *    through the real runner origin, worker, QuickJS and codecs, judged by
 *    the same judge as the app. Milliseconds per challenge.
 * 2. Workspace journey (every browser): for one challenge per distinct
 *    signature shape (plain values, lists, trees…), submit each reference
 *    through the real UI, which covers the editor, Monaco's TS emit, storage
 *    and results.
 */
import { resolve } from 'node:path'
import { codecsFor, declarationsFor, judgeSuite, runShape, type CaseReport } from '@practice/judge'
import { loadAll, type LoadedChallenge } from '../packages/content/src/load.ts'
import { compileTypeScript } from '../packages/content/src/typescript.ts'
import { RUNNER } from './origins.ts'
import { expect, test } from './fixtures.ts'
import { setCode } from './helpers.ts'

const { challenges } = await loadAll(resolve('challenges'))
const RUNNABLE = ['javascript', 'typescript'] as const

/** One representative per distinct combination of codecs, so every code path is covered in every browser. */
function representatives(list: LoadedChallenge[]): LoadedChallenge[] {
  const seen = new Map<string, LoadedChallenge>()
  for (const c of list) {
    const key = JSON.stringify([c.meta.entry.kind, codecsFor(c.meta)])
    if (!seen.has(key)) seen.set(key, c)
  }
  return [...seen.values()]
}

test.describe('runner sweep', () => {
  test.skip(({ browserName }) => browserName !== 'chromium', 'The full sweep runs once, in Chromium; other browsers run the journey below.')

  test('every reference scores 100 through the browser runner', async ({ page }) => {
    test.setTimeout(10 * 60_000)
    await page.goto('/')
    await page.evaluate(async (runnerUrl) => {
      const origin = new URL(runnerUrl).origin
      const frame = document.createElement('iframe')
      frame.setAttribute('sandbox', 'allow-scripts allow-same-origin')
      frame.src = runnerUrl
      const loaded = new Promise((r) => frame.addEventListener('load', r, { once: true }))
      document.body.appendChild(frame)
      await loaded
      const channel = new MessageChannel()
      const ready = new Promise((r) => (channel.port1.onmessage = r))
      frame.contentWindow!.postMessage({ kind: 'hello', protocolVersion: 1, sessionId: 'sweep' }, origin, [channel.port2])
      await ready
      // Exposed for the loop below: send one execute request, collect results until it ends.
      ;(window as unknown as { __sweep: (request: unknown) => Promise<unknown[]> }).__sweep = (request) =>
        new Promise((resolve) => {
          const events: unknown[] = []
          channel.port1.onmessage = (e) => {
            events.push(e.data)
            if (['runComplete', 'cancelled', 'runFailed'].includes(e.data?.kind)) resolve(events)
          }
          channel.port1.postMessage(request)
        })
    }, `${RUNNER}/`)

    const failures: string[] = []
    let runs = 0
    for (const challenge of challenges) {
      // Types are checked in the app, not the runner: types.spec.ts covers every one.
      if (challenge.meta.entry.kind === 'types') continue
      for (const language of RUNNABLE) {
        if (!challenge.meta.languages.includes(language)) continue
        const source = challenge.references[language]!
        const js = language === 'typescript' ? compileTypeScript(source, declarationsFor(challenge.meta)).js : source
        if (!js) {
          failures.push(`${challenge.meta.id} (${language}): reference does not compile`)
          continue
        }
        const events = (await page.evaluate((request) => (window as unknown as { __sweep: (r: unknown) => Promise<unknown[]> }).__sweep(request), {
          kind: 'execute',
          protocolVersion: 1,
          runId: `sweep-${runs++}`,
          language: 'javascript',
          source: js,
          ...runShape(challenge.meta),
          cases: challenge.cases.map((c) => ({ caseId: c.id, args: c.args })),
          limits: { executionMs: 5000, outputBytes: 65536, memoryBytes: 64 * 1024 * 1024 },
        })) as ({ kind: 'caseResult' } & CaseReport)[]
        const reports = events.filter((e) => e.kind === 'caseResult')
        const result = judgeSuite(challenge.meta, challenge.cases, reports)
        if (result.score !== 100) {
          const first = result.cases.find((c) => c.verdict !== 'passed')
          failures.push(`${challenge.meta.id} (${language}): ${result.passed}/${result.total}, first failure ${first?.caseId}: ${first?.verdict} ${first?.detail ?? ''}`)
        }
      }
    }
    expect(failures).toEqual([])
    expect(runs).toBeGreaterThan(0)
  })
})

test.describe('workspace journey', () => {
  for (const challenge of representatives(challenges)) {
    for (const language of RUNNABLE) {
      if (!challenge.meta.languages.includes(language)) continue
      test(`${challenge.meta.id} (${language}): the reference scores 100 through the workspace`, async ({ page }) => {
        await page.goto(`/solve/${challenge.meta.id}/${language}`)
        await expect(page.getByTestId('code-editor').locator('.view-lines')).toBeVisible()
        await setCode(page, challenge.references[language]!, challenge.meta.revision)
        await page.getByTestId('run-tests').click()
        const total = challenge.cases.length
        await expect(page.getByTestId('run-summary')).toContainText(`Passed ${total} of ${total} tests`, { timeout: 20_000 })
        await expect(page.getByTestId('run-summary')).toContainText('Score 100')
      })
    }
  }
})
