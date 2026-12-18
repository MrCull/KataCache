import { readFileSync } from 'node:fs'
import type { Page } from '@playwright/test'
import { expect, test } from './fixtures.ts'
import { RUNNER } from './origins.ts'

/**
 * Drives the runner's execution protocol from the app's origin, exactly as the
 * workspace will: handshake, then execute/cancel over the dedicated port.
 */
type Step = { send: Record<string, unknown>; afterMs?: number }

async function session(page: Page, steps: Step[], waitForEnds: number, timeoutMs = 20_000) {
  return page.evaluate(
    async ({ runnerUrl, steps, waitForEnds, timeoutMs }) => {
      const origin = new URL(runnerUrl).origin
      const frame = document.createElement('iframe')
      frame.setAttribute('sandbox', 'allow-scripts allow-same-origin')
      frame.src = runnerUrl
      const loaded = new Promise((r) => frame.addEventListener('load', r, { once: true }))
      document.body.appendChild(frame)
      await loaded
      const channel = new MessageChannel()
      // eslint-disable-next-line @typescript-eslint/no-explicit-any -- loosely typed protocol messages under test
      const events: { at: number; data: any }[] = []
      const started = performance.now()
      let ends = 0
      const done = new Promise<void>((resolve) => {
        channel.port1.onmessage = (e) => {
          events.push({ at: Math.round(performance.now() - started), data: e.data })
          if (['runComplete', 'cancelled', 'runFailed'].includes(e.data?.kind) && ++ends >= waitForEnds) resolve()
        }
        setTimeout(resolve, timeoutMs)
      })
      frame.contentWindow!.postMessage({ kind: 'hello', protocolVersion: 1, sessionId: 'exec-test' }, origin, [channel.port2])
      await new Promise((r) => setTimeout(r, 300))
      for (const step of steps) {
        if (step.afterMs) await new Promise((r) => setTimeout(r, step.afterMs))
        channel.port1.postMessage(step.send)
      }
      await done
      return events
    },
    { runnerUrl: `${RUNNER}/`, steps, waitForEnds, timeoutMs },
  )
}

const pairSum = readFileSync('challenges/algorithms/pair-sum/reference/solution.js', 'utf8')
const cases = JSON.parse(readFileSync('challenges/algorithms/pair-sum/cases.json', 'utf8')) as {
  id: string
  args: unknown[]
  expected: unknown
}[]

const execute = (runId: string, source: string, opts: { executionMs?: number; cases?: typeof cases } = {}) => ({
  kind: 'execute',
  protocolVersion: 1,
  runId,
  language: 'javascript',
  source,
  entry: 'pairSum',
  cases: (opts.cases ?? cases).map((c) => ({ caseId: c.id, args: c.args })),
  limits: { executionMs: opts.executionMs ?? 5000, outputBytes: 65536, memoryBytes: 64 * 1024 * 1024 },
  codecs: { params: ['json', 'json'], returns: 'json' },
})

test.beforeEach(async ({ page }) => {
  await page.goto('/challenges')
})

test('runs the Pair sum reference and returns one result per case', async ({ page }) => {
  const events = await session(page, [{ send: execute('r1', pairSum) }], 1)
  const results = events.filter((e) => e.data.kind === 'caseResult').map((e) => e.data)
  expect(results.map((r) => r.caseId)).toEqual(cases.map((c) => c.id))
  for (const [i, r] of results.entries()) expect(r).toMatchObject({ outcome: 'returned', value: cases[i]!.expected })
  expect(events.at(-1)!.data).toEqual({ kind: 'runComplete', protocolVersion: 1, runId: 'r1' })
})

test('an infinite loop times out and the remaining cases are not run', async ({ page }) => {
  const events = await session(page, [{ send: execute('r2', 'export function pairSum() { while (true) {} }', { executionMs: 500 }) }], 1)
  const results = events.filter((e) => e.data.kind === 'caseResult').map((e) => e.data.outcome)
  expect(results[0]).toBe('timeout')
  expect(new Set(results.slice(1))).toEqual(new Set(['not-run']))
  expect(events.at(-1)!.data.kind).toBe('runComplete')
})

test('Stop terminates a running solution quickly and the runner stays usable', async ({ page }) => {
  const events = await session(
    page,
    [
      { send: execute('r3', 'export function pairSum() { while (true) {} }', { executionMs: 30_000 }) },
      { send: { kind: 'cancel', protocolVersion: 1, runId: 'r3' }, afterMs: 700 },
      { send: execute('r4', pairSum), afterMs: 50 },
    ],
    2,
  )
  const cancelled = events.find((e) => e.data.kind === 'cancelled')
  expect(cancelled?.data.runId).toBe('r3')
  expect(cancelled!.at).toBeLessThan(5000)
  expect(events.filter((e) => e.data.runId === 'r3' && e.data.kind === 'caseResult')).toEqual([])
  expect(events.at(-1)!.data).toMatchObject({ kind: 'runComplete', runId: 'r4' })
})

test('learner code has no network, timers or DOM', async ({ page }) => {
  const probe = `export function pairSum() {
    return [typeof fetch, typeof XMLHttpRequest, typeof WebSocket, typeof importScripts, typeof setTimeout, typeof document, typeof postMessage, typeof indexedDB]
  }`
  const events = await session(page, [{ send: execute('r5', probe, { cases: cases.slice(0, 1) }) }], 1)
  const result = events.find((e) => e.data.kind === 'caseResult')!.data
  // The returned value fails the int32[] contract, but the runner reports it faithfully.
  expect(result.value).toEqual(Array(8).fill('undefined'))
})

test('a second run while one is active is refused as busy', async ({ page }) => {
  const events = await session(
    page,
    [
      { send: execute('r6', 'export function pairSum() { while (true) {} }', { executionMs: 1000 }) },
      { send: execute('r7', pairSum), afterMs: 100 },
    ],
    2,
  )
  expect(events.find((e) => e.data.runId === 'r7')!.data).toMatchObject({ kind: 'runFailed', reason: 'busy' })
})

test('malformed requests are refused without running anything', async ({ page }) => {
  const bad = { ...execute('r8', pairSum), language: 'cobol' }
  const events = await session(page, [{ send: bad }], 1, 3000)
  expect(events.map((e) => e.data)).toContainEqual({ kind: 'runFailed', protocolVersion: 1, runId: 'r8', reason: 'invalid-request' })
  expect(events.filter((e) => e.data.kind === 'caseResult')).toEqual([])
})

test('the browser runner keeps a margin above the 1,000-level recursion budget', async ({ page }) => {
  const deep = 'export function pairSum(n) { const f = (k) => (k === 0 ? 0 : 1 + f(k - 1)); return [f(n), 0] }'
  const events = await session(page, [{ send: execute('r9', deep, { cases: [{ id: 'deep', args: [1250, 0], expected: [1250, 0] }] }) }], 1)
  const result = events.find((e) => e.data.kind === 'caseResult')!.data
  expect(result).toMatchObject({ outcome: 'returned', value: [1250, 0] })
})

test('Python keeps a margin above the 1,000-level recursion budget, and stops deeper recursion with a clear error', async ({ page }) => {
  const deep = 'def pair_sum(n, _):\n    def f(k):\n        return 0 if k == 0 else 1 + f(k - 1)\n    return [f(n), 0]\n'
  const request = { ...execute('r10', deep, { cases: [{ id: 'deep', args: [2500, 0], expected: [2500, 0] }, { id: 'too-deep', args: [100_000, 0], expected: [0, 0] }] }), language: 'python' }
  const events = await session(page, [{ send: request }], 1, 60_000)
  const results = events.filter((e) => e.data.kind === 'caseResult').map((e) => e.data)
  expect(results[0]).toMatchObject({ caseId: 'deep', outcome: 'returned', value: [2500, 0] })
  expect(results[1]).toMatchObject({ caseId: 'too-deep', outcome: 'threw', error: expect.stringContaining('RecursionError') })
})
